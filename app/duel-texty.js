// Karetní duel: texty karet (docs/sovicka/85-karetni-duel.md, oddíl 85.31, slovníček závazných slov tamtéž).
// Jediné místo, kde je napsané, co která karta umí. Čísla a pravidla má duel-katalog.js a duel.js, tady je jen čeština k nim.
// - s = věta do panelu a na dlaždici (stačí k rozhodnutí), d = věta do detailu (celé vysvětlení, bez d platí s).
// - [já|soupeř]: první část platí pro hráčovu kartu, druhá pro kartu soupeře. {ho}, {mu}, {nej}… skloňuje podle rodu druhu.
// - w = kdy věta platí: 'play' (jen ve chvíli, kdy kartu někdo zahraje), jinak pořád, dokud je tvor na poli.
// - Pojem na kartě nikdy nestojí sám. Pojmenované jsou jen Hlídka a Skrytý (odkazují na ně jiné karty), zbytek je věta.
// - Bonus za správnou odpověď se skládá z čísel enginu (Duel.vedeniOf), takže počítá i s výchovou z Hnízda.
// - Výchova (oddíl 136): bodyText(vy) = co dá jídlo (posílený útok nebo výdrž), skillText(sk, druh) = co dá naučená schopnost zrovna
//   u tohohle druhu. Stejné věty používá profil v Hnízdě. Hráči se píše „útok“ a „výdrž“,
//   nikdy „tělo“.
// Věty jsou ověřené proti enginu v tests/duel-texty.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel.js') : root.MudrlantDuel
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelTexty = api;
})(typeof self !== 'undefined' ? self : this, (K, Duel) => {
    'use strict';
    // --- Rod podle krátkého jména na kartě (Beruška ona, Šnek on, Kuřátko ono) ---
    const FEMALE = ['palena', 'pustovka', 'krahujova', 'snezna', 'sykora', 'vlastovka', 'kachna', 'cervenka', 'sojka', 'straka', 'postolka', 'kareta', 'chobotnice', 'husa', 'labut', 'slepice', 'jesterka', 'uzovka', 'zelvicka', 'beruska', 'vazka',
        'svetluska', 'tarantule', 'rumenice', 'naga', 'salamandra', 'kokatrice', 'wyverna', 'amfisbaena', 'jezura', 'lochneska', 'hydra', 'cetie', 'tinama',
        'strasna', 'dvoubarva', 'barvirska', 'trojbarva', 'rohatka', 'krevetka', 'vlha', 'modrinka', 'penkava', 'parukarka', 'krivka', 'kane', 'zluva', 'rosnicka', 'agama', 'mandarinka'];
    const genderOf = (id) => (FEMALE.includes(id) ? 'f' : id === 'kure' || K.EGGS[id] ? 'n' : 'm');
    const FORMS = {
        ho: ['ho', 'ji', 'ho'], mu: ['mu', 'jí', 'mu'], nej: ['něj', 'ni', 'něj'], nem: ['něm', 'ní', 'něm'], sam: ['sám', 'sama', 'samo'], a: ['', 'a', 'o'],
        odkryty: ['odkrytý', 'odkrytá', 'odkryté'], skryty: ['skrytý', 'skrytá', 'skryté'], Skryty: ['Skrytý', 'Skrytá', 'Skryté'], porazeny: ['poražený', 'poražená', 'poražené'], svinuty: ['svinutý', 'svinutá', 'svinuté'], jedovaty: ['jedovatý', 'jedovatá', 'jedovaté']
    };
    // Obraty, které se opakují, mají jediné znění
    const PHRASES = {
        zahraj: 'Když {ho} [zahraješ|soupeř zahraje]', konec: 'Na konci [tvého tahu|tahu soupeře]', zacatek: 'Na začátku [tvého tahu|tahu soupeře]',
        pristi: '[ve tvém příštím tahu|v příštím tahu soupeře]', jeho: '[v příštím tahu soupeře|ve tvém příštím tahu]'
    };
    // sex = rod konkrétního tvora z Hnízda ('m', 'f'), jinak rod druhu
    const say = (text, id, foe, sex = '') => {
        const g = { m: 0, f: 1, n: 2 }[sex || genderOf(id)];
        return text.replace(/\{(\w+)\}/g, (all, key) => PHRASES[key] || all)
            .replace(/\[([^|\]]*)\|([^\]]*)\]/g, (all, mine, his) => (foe ? his : mine))
            .replace(/\{(\w+)\}/g, (all, key) => FORMS[key][g]);
    };
    const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
    const count = (n, one, few, many) => `${n} ${n === 1 ? one : n < 5 ? few : many}`;
    const vydrze = (n) => count(n, 'výdrž', 'výdrže', 'výdrží');
    const karty = (n) => count(n, 'kartu', 'karty', 'karet');

    // --- Skupiny: v detailu, v návodu a v Hnízdě. one = štítek na kartě, na = 4. pád ('zaútočí na ptáka'), kdo = 1. pád ('zaútočí
    // pták'), koho a proti = 4. a 3. pád množného čísla ('silnější útok na ptáky', 'slabší obrana proti ptákům'),
    // kazdy = co má celá skupina ('Umí to každý pták') ---
    const GROUP = {
        sova: { one: 'Sova', kdo: 'sova', na: 'sovu', koho: 'sovy', proti: 'sovám', kazdy: 'každá sova' }, ptak: { one: 'Pták', kdo: 'pták', na: 'ptáka', koho: 'ptáky', proti: 'ptákům', kazdy: 'každý pták' },
        plaz: { one: 'Plaz', kdo: 'plaz, obojživelník nebo ryba', na: 'plaza, obojživelníka nebo rybu', koho: 'plazy, obojživelníky a ryby', proti: 'plazům, obojživelníkům a rybám', kazdy: 'každý plaz, obojživelník i ryba' }, bezob: { one: 'Bezobratlý', kdo: 'bezobratlý', na: 'bezobratlého', koho: 'bezobratlé', proti: 'bezobratlým', kazdy: 'každý bezobratlý' },
        baj: { one: 'Bájný tvor', kdo: 'bájný tvor', na: 'bájného tvora', koho: 'bájné tvory', proti: 'bájným tvorům', kazdy: 'každý bájný tvor' }, savec: { one: 'Savec', kdo: 'savec', na: 'savce', koho: 'savce', proti: 'savcům', kazdy: 'každý savec' }
    };

    // --- Vlastnosti tvorů. off = co říct, když o vlastnost na poli přišel ---
    const TRAITS = {
        hlidka: {
            name: 'Hlídka', art: 'stav-straz', s: 'Hlídka: [soupeř smí|smíš] útočit jen na tvory s Hlídkou.',
            d: 'Dokud je na poli, [soupeř smí|smíš] útočit jen na tvory s Hlídkou. Na [tvého hrdinu|hrdinu soupeře], na vejce ani na tvory bez Hlídky zaútočit [nesmí|nesmíš].'
        },
        skryty: {
            name: '{Skryty}', art: 'stav-skryty', s: '{Skryty}: dokud nezaútočí, [soupeř na {nej} zaútočit nesmí|nesmíš na {nej} zaútočit].',
            d: 'Dokud {sam} nezaútočí, [soupeř na {nej} nesmí|nesmíš na {nej}] zaútočit ani použít kartu. Výdrž {mu} uberou jen účinky, které zasáhnou všechny tvory najednou.',
            off: 'Už není {skryty}. [Soupeř na {nej} smí|Smíš na {nej}] zaútočit.'
        },
        ocas: { art: 'stav-stit', s: 'Když má poprvé ztratit výdrž, neztratí nic.', d: 'Když má poprvé ztratit výdrž, neztratí nic. Podruhé už ji ztratí normálně.', off: 'První ztrátu výdrže už odvrátil{a}. Teď ztrácí výdrž normálně.' },
        jed: { art: 'stav-jed', s: 'Je {jedovaty}: tvor, kterému v boji ubere výdrž, je hned poražený.', x: 'Je {jedovaty}: komu v boji ubere výdrž, toho hned porazí.', d: 'Je {jedovaty}. Když v boji ubere jinému tvorovi aspoň 1 výdrž, je ten tvor hned poražený, i kdyby mu výdrž zbývala. Platí to, když útočí, i když se brání.', open: 'Je {jedovaty}. Když zaútočí na jiného tvora a ubere mu aspoň 1 výdrž, je ten tvor hned poražený. Dokud je {odkryty}, při obraně to neplatí.' },
        rychly: { w: 'play', icon: 'zap', s: 'Smí zaútočit hned v tahu, kdy {ho} [zahraješ|soupeř zahraje].', d: 'Smí zaútočit hned v tahu, kdy {ho} [zahraješ|soupeř zahraje]. Jiní tvorové smí hned zaútočit jen na odkryté tvory.' },
        vypad: { w: 'play', icon: 'zap', s: 'Hned v tahu, kdy {ho} [zahraješ|soupeř zahraje], smí zaútočit na tvora. Na hrdinu až v dalším.', x: 'Po zahrání smí hned zaútočit na tvora, na hrdinu až v dalším tahu.', d: 'Hned v tahu, kdy {ho} [zahraješ|soupeř zahraje], smí zaútočit na tvora nebo na vejce, ale ne na hrdinu. Od [tvého příštího tahu|příštího tahu soupeře] smí útočit i na hrdinu.' },
        pancir: { art: 'stav-stit', s: 'Když má ztratit výdrž, ztratí vždy o 1 méně.', x: 'Výdrže ztratí vždy o 1 méně.', d: 'Když má ztratit výdrž, ztratí vždy o 1 méně. Místo 3 ztratí 2, místo 1 neztratí nic.' },
        svine: { art: 'stav-stit', s: 'Dokud nezaútočí, ztratí vždy o 2 výdrže méně.', d: 'Dokud poprvé nezaútočí, je {svinuty} do klubíčka: když má ztratit výdrž, ztratí o 2 méně. Místo 3 ztratí 1, místo 2 neztratí nic.', off: 'Po prvním útoku už není {svinuty} a ztrácí výdrž normálně.' },
        feign: { icon: 'shield-check', s: 'Když má být poprvé {porazeny}, zůstane na poli s 1 výdrží.', d: 'Když má být poprvé {porazeny}, zůstane na poli s 1 výdrží. Podruhé už {ho} nic nezachrání.', off: 'Jednou už se zachránil{a}. Příště bude {porazeny}.' },
        prelet: {
            icon: 'feather', s: 'Smí zaútočit na kohokoli, i když [má soupeř|máš] Hlídku.', x: 'Útočit smí na kohokoli i přes Hlídku.',
            d: 'Smí zaútočit na hrdinu, na vejce i na každého tvora, který není skrytý, i když [má soupeř|máš] na poli tvora s Hlídkou. Jiní tvorové musí v takové chvíli zaútočit na tvora s Hlídkou.'
        },
        jedptaci: { art: 'stav-jed', s: 'Každý pták, se kterým bojuje, je hned poražený.', d: 'Když zaútočí na ptáka nebo když pták zaútočí na {nej}, je ten pták hned poražený, i kdyby mu výdrž zbývala. Sovy se mezi ptáky nepočítají.', open: 'Když zaútočí na ptáka, je ten pták hned poražený, i kdyby mu výdrž zbývala. Dokud je {odkryty}, při obraně to neplatí. Sovy se mezi ptáky nepočítají.' },
        restealth: { art: 'stav-skryty', s: '{zacatek} se znovu skryje.', d: '{zacatek} se pokaždé znovu skryje, i když předtím zaútočil{a}.' },
        restealthOnce: { art: 'stav-skryty', s: 'Po prvním útoku se příští tah ještě jednou skryje.', d: 'Po prvním útoku se na začátku [tvého příštího tahu|příštího tahu soupeře] ještě jednou skryje. Po druhém útoku už ne.' },
        first: { icon: 'swords', s: 'Když útokem porazí tvora, {sam} v boji výdrž neztratí.', d: 'Když zaútočí a tvora tím porazí, {sam} v tom boji žádnou výdrž neztratí. Když ho neporazí, ztratí výdrž jako každý jiný tvor.' },
        vejir: { art: 'stat-utok', s: 'Tvor, který na {nej} zaútočí, má při tom útok o 2 nižší.' },
        nospell: { icon: 'shield', s: 'Pomůcky a Prostředí {mu} výdrž neuberou.', d: 'Žádná Pomůcka ani Prostředí {mu} neubere výdrž. Ubrat ji můžou jen tvorové a Lsti.' },
        noface: { icon: 'ban', s: 'Na hrdinu útočit nesmí.', d: 'Smí útočit na tvory a na vejce. Na hrdinu zaútočit nesmí.' },
        dvojity: { icon: 'swords', s: 'Smí zaútočit dvakrát za tah.', d: 'V každém [tvém tahu|tahu soupeře] smí zaútočit dvakrát, na stejný cíl nebo na dva různé.' },
        skrceni: { art: 'stav-spanek', s: 'Tvor, kterému v boji ubere výdrž, nesmí v příštím tahu útočit.', d: 'Když v boji ubere jinému tvorovi výdrž a neporazí ho, nesmí ten tvor {jeho} zaútočit.' }
    };

    // --- Účinky druhů. lost(c) = účinek tvora na poli už proběhl, off = co pak říct, live(c) = věta podle stavu na poli ---
    const hit = (n) => ({ w: 'play', art: 'stat-utok', s: `{zahraj}, vybraný [tvor soupeře|tvůj tvor] ztratí ${vydrze(n)}.`, d: `{zahraj}, [vybereš|vybere si] jednoho [tvora soupeře|tvého tvora] a ten ztratí ${vydrze(n)}.` });
    // Lov druhu navíc (hunt v katalogu): věta do panelu tam, kde na ni je místo, v detailu ji nahrazuje blok Silnější proti
    const hunt = (g) => ({ icon: 'swords', s: `Když zaútočí na ${GROUP[g].na}, ubere mu o 1 výdrž víc.`, d: null });
    // Stejný účinek má víc druhů, proto je věta jen jednou
    const SLEEP = { w: 'play', art: 'stav-spanek', s: '{zahraj}, vybraný [tvor soupeře|tvůj tvor] nesmí v příštím tahu útočit.', x: 'Po zahrání nesmí vybraný [tvor soupeře|tvůj tvor] v příštím tahu útočit.', d: '{zahraj}, [vybereš|vybere si] jednoho [tvora soupeře|tvého tvora] a ten nesmí {jeho} zaútočit.' };
    const HEAL_TEAM = { w: 'play', art: 'stat-vydrz', s: '{zahraj}, vrátí se každému [tvému tvorovi|tvorovi soupeře] 1 výdrž.', x: 'Po zahrání vrátí 1 výdrž každému [tvému tvorovi|tvorovi soupeře].', d: '{zahraj}, vrátí se každému [tvému tvorovi|tvorovi soupeře] na poli 1 ztracená výdrž. Kdo žádnou neztratil, nedostane nic.' };
    const HEAL_ONE = { art: 'stat-vydrz', s: '{konec} vrátí 1 výdrž jinému [tvému tvorovi|tvorovi soupeře], kterému jí chybí nejvíc.', d: '{konec} vrátí 1 výdrž jinému [tvému tvorovi|tvorovi soupeře]. Hra sama vybere toho, kterému chybí nejvíc.' };
    const BUFF_OTHER = { w: 'play', art: 'stat-vydrz', s: '{zahraj}, přidá 1 výdrž jinému [tvému tvorovi, kterého vybereš|tvorovi soupeře].', d: '{zahraj}, [vybereš|vybere si] jiného svého tvora na poli a ten má výdrž o 1 vyšší až do konce hry.' };
    const GROW = { art: 'stat-vydrz', s: '{konec} se {mu} zvýší výdrž o 1.', d: '{konec} se {mu} pokaždé zvýší výdrž o 1.' };
    const thorns = (n) => ({ calm: true, art: 'stat-utok', s: `Tvor, který na {nej} zaútočí, ztratí navíc ${vydrze(n)}.`, d: `Tvor, který na {nej} zaútočí, ztratí ${vydrze(n)} navíc k té, kterou ztratí v boji.` });
    const HEAL_TWO = { art: 'stat-vydrz', s: '{konec} vrátí 2 výdrže jinému [tvému tvorovi|tvorovi soupeře], kterému jí chybí nejvíc.', d: '{konec} vrátí 2 výdrže jinému [tvému tvorovi|tvorovi soupeře]. Hra sama vybere toho, kterému chybí nejvíc.' };
    const REBIRTH = { art: 'stat-vydrz', s: 'Když je poprvé {porazeny}, hned se vrátí na pole s plnou výdrží.', d: 'Když je poprvé {porazeny}, hned se vrátí na pole s plnou výdrží. Útočit smí zase od [tvého příštího tahu|příštího tahu soupeře]. Podruhé už se nevrátí.', lost: c => c.rb === false, off: 'Jednou už se na pole vrátil. Podruhé se nevrátí.' };
    const LANTERN = { art: 'lucerna-sviti', s: 'Dokud je na poli, [dostaneš|dostane soupeř] na začátku každého svého tahu 1 lucernu navíc.', x: 'Na poli [ti|soupeři] dává každý tah 1 lucernu navíc.', d: 'Dokud je na poli, [dostaneš|dostane soupeř] na začátku každého svého tahu 1 lucernu navíc.' };
    const REVEAL = [
        { w: 'play', art: 'stav-lest', s: '{zahraj}, [uvidíš Lsti soupeře|uvidí tvoje Lsti] a [jeho|tvoji] tvorové přestanou být skrytí.', d: '{zahraj}, [uvidíš, jaké Lsti má soupeř nastražené|uvidí, jaké Lsti máš nastražené]. Lsti tím nezmizí a dál se spustí.' },
        { w: 'play', art: 'stav-skryty', s: '', d: 'Skrytí tvorové [soupeře|na tvé straně] přestanou být skrytí, takže na ně [smíš|soupeř smí] hned zaútočit.' }
    ];
    const KICK = { art: 'stat-utok', s: 'Když zaútočí na tvora, má při tom útok o 2 vyšší.', d: 'Když zaútočí na tvora, má při tom útok o 2 vyšší. Při útoku na hrdinu ne.' };
    const full = (who, name) => ({ art: 'stat-utok', s: 'V boji ubere plný počet výdrže i tvorům, kteří jí jinak ztrácejí méně.', x: 'V boji ubere vždy plný počet výdrže.', d: `Někteří tvorové ztrácejí výdrže méně, než by měli, nebo napoprvé žádnou. Když ale bojují ${who}, ztratí jí tolik, kolik má ${name} útok.` });
    const EFFECTS = {
        sycek: [hunt('bezob')],
        vyrecek: [hunt('bezob')],
        kralici: [SLEEP, hunt('bezob')],
        virginsky: [full('s výrem virginským', 'výr')],
        brylaty: [KICK],
        americky: [HEAL_TEAM],
        trpaslici: [hunt('bezob')],
        krahujova: [hunt('ptak')],
        cap: [hunt('plaz')],
        varan: [hunt('ptak')],
        gekon: [hunt('bezob')],
        agama: [SLEEP],
        vazka: [hunt('bezob')],
        palena: [{ w: 'play', art: 'stat-utok', s: '{zahraj}, vybraný [tvor soupeře|tvůj tvor] ztratí 1 výdrž, savec 2.', d: '{zahraj}, [vybereš|vybere si] jednoho [tvora soupeře|tvého tvora] a ten ztratí 1 výdrž. Když je to savec, ztratí 2 výdrže.' }],
        kalous: [{ art: 'stat-vydrz', s: 'Všechny ostatní [tvé sovy|sovy soupeře] mají výdrž o 1 vyšší, i ty, které [zahraješ|soupeř zahraje] později.', d: 'Všechny ostatní [tvé sovy|sovy soupeře] na poli mají výdrž o 1 vyšší. Dokud je kalous na poli, platí to i pro každou sovu, kterou [zahraješ|soupeř zahraje] později. Sovám vyšší výdrž zůstane, i když bude kalous poražený.' }],
        kulisek: [{ w: 'play', art: 'stat-utok', s: '{zahraj}, mají [tvoje ostatní sovy|ostatní sovy soupeře] v tomhle tahu útok o 1 vyšší.', d: '{zahraj}, mají [tvoje ostatní sovy|ostatní sovy soupeře] na poli v tomhle tahu útok o 1 vyšší. Pro sovy, které přijdou na pole až po {nem}, to neplatí.' }],
        rousny: [HEAL_ONE],
        belavy: [{ art: 'stat-utok', s: 'Když poprvé ztratí výdrž, má už napořád útok o 1 vyšší.', d: 'Když poprvé ztratí výdrž a zůstane na poli, má útok o 1 vyšší až do konce hry.', lost: c => c.enr, off: 'Útok už má o 1 vyšší, protože ztratil výdrž. Podruhé se útok nezvýší.' }],
        bradaty: REVEAL,
        vyr: [hit(2)],
        blakiston: [{ art: 'stat-vydrz', s: 'Když útokem porazí tvora, vrátí se {mu} 2 výdrže.', d: 'Když zaútočí, porazí tvora a {sam} zůstane na poli, vrátí se {mu} 2 ztracené výdrže. Když tvora porazí při obraně, nevrátí se nic.' }],
        kos: [BUFF_OTHER], mandarinka: [BUFF_OTHER], spacek: [BUFF_OTHER], kvesal: [HEAL_TEAM],
        vrabec: [{ w: 'play', art: 'karta-vrabec', s: '{zahraj}, přiletí i druhý vrabec s útokem 1 a výdrží 1.', d: '{zahraj}, přiletí na pole i druhý vrabec s útokem 1 a výdrží 1. Když už na [tvém poli|poli soupeře] není volné místo, nepřiletí.' }],
        plamenak: [GROW],
        papuchalk: [{ art: 'rub', s: 'Když útokem porazí tvora, [vezmeš si|soupeř si vezme] kartu z balíčku.', d: 'Když zaútočí, porazí tvora a {sam} zůstane na poli, [vezmeš si|soupeř si vezme] 1 kartu z balíčku. Když tvora porazí při obraně, kartu [nedostaneš|nedostane].' }],
        kolibrik: [HEAL_TEAM],
        husa: [{ art: 'stat-vydrz', s: 'Všichni ostatní [tvoji ptáci|ptáci soupeře] mají výdrž o 1 vyšší, i ti, které [zahraješ|soupeř zahraje] později.', d: 'Všichni ostatní [tvoji ptáci|ptáci soupeře] na poli mají výdrž o 1 vyšší. Dokud je husa na poli, platí to i pro každého ptáka, kterého [zahraješ|soupeř zahraje] později. Ptákům vyšší výdrž zůstane, i když bude husa poražená. Sovy se mezi ptáky nepočítají.' }],
        labut: [{ art: 'stat-vydrz', s: '{konec} vrátí [tvému hrdinovi|hrdinovi soupeře] 1 výdrž.', d: '{konec} vrátí [tvému hrdinovi|hrdinovi soupeře] 1 ztracenou výdrž. Víc, než měl na začátku hry, mu nepřidá.' }],
        kakadu: [{ w: 'play', art: 'stat-utok', s: '{zahraj}, mají [tvoji ostatní tvorové|ostatní tvorové soupeře] v tomhle tahu útok o 1 vyšší.', d: '{zahraj}, mají [tvoji ostatní tvorové|ostatní tvorové soupeře] na poli v tomhle tahu útok o 1 vyšší. Pro tvory, kteří přijdou na pole až po {nem}, to neplatí.' }],
        ara: [full('s arou', 'ara')],
        sojka: REVEAL,
        strakapoud: [full('se strakapoudem', 'strakapoud')],
        dlask: [full('s dlaskem', 'dlask')],
        holub: [HEAL_ONE],
        brhlik: [GROW],
        postolka: [hunt('savec')],
        tinama: [HEAL_ONE],
        sokol: [hunt('ptak')],
        albatros: [{ art: 'stat-utok', s: '{konec} ztratí [hrdina soupeře|tvůj hrdina] 1 výdrž.', d: '{konec} ztratí [hrdina soupeře|tvůj hrdina] pokaždé 1 výdrž.' }],
        slepice: [{ art: 'karta-kuratko', s: '{konec} přivede kuřátko s útokem 1 a výdrží 1. Celkem nejvýš dvě.', d: '{konec} přivede na pole kuřátko s útokem 1 a výdrží 1. Dokud je na poli, přivede nejvýš dvě. Když už na [tvém poli|poli soupeře] není volné místo, kuřátko nepřijde.', lost: c => c.ch >= 2, off: 'Dvě kuřátka už přivedla, další nepřijde.' }],
        pstros: [KICK],
        jesterka: [{ art: 'stat-utok', s: '{zacatek} se jí zvýší útok o 1, nejvýš na 4.', d: '{zacatek} se jí pokaždé zvýší útok o 1, dokud nemá útok 4.', lost: c => c.a >= 4, off: 'Útok má 4 nebo víc, dál už se sám nezvýší.' }],
        zelvicka: [{ w: 'play', art: 'lucerna-sviti', s: '{zahraj}, [dostaneš|dostane] hned 1 lucernu.', x: 'Po zahrání [dostaneš|dostane soupeř] hned 1 lucernu.', d: '{zahraj}, [dostaneš|dostane] hned 1 lucernu, kterou [můžeš|může] v tomhle tahu použít.' }],
        raptor: [{ icon: 'swords', s: 'Když útokem porazí tvora, smí zaútočit znovu.', d: 'Když zaútočí, porazí tvora a {sam} zůstane na poli, smí ve stejném tahu zaútočit znovu. Může se to opakovat.' }],
        pterodaktyl: [hit(1)],
        axolotl: [{ art: 'stat-vydrz', s: '{konec} se {mu} vrátí všechna ztracená výdrž.' }],
        hydra: [{ art: 'stat-vydrz', s: '{konec} se {mu} vrátí všechna ztracená výdrž.' }],
        bazilisek: [hit(2)],
        koi: [{ art: 'stat-vydrz', s: 'Všichni ostatní [tvoji|soupeřovi] plazi, obojživelníci a ryby mají výdrž o 1 vyšší, i ti, které [zahraješ|zahraje] později.', d: 'Všichni ostatní [tvoji plazi, obojživelníci a ryby|plazi, obojživelníci a ryby soupeře] na poli mají výdrž o 1 vyšší. Dokud je kapr koi na poli, platí to i pro ty, které [zahraješ|soupeř zahraje] později. Vyšší výdrž jim zůstane, i když bude kapr koi poražený.' }],
        motyl: [thorns(2)],
        stegosaurus: [thorns(2)],
        brachiosaurus: REVEAL,
        archaeopteryx: [hunt('bezob')],
        krevetka: [{ art: 'stat-vydrz', s: 'Všichni ostatní [tvoji bezobratlí|bezobratlí soupeře] mají výdrž o 1 vyšší, i ti, které [zahraješ|soupeř zahraje] později.', d: 'Všichni ostatní [tvoji bezobratlí|bezobratlí soupeře] na poli mají výdrž o 1 vyšší. Dokud je krevetka na poli, platí to i pro každého bezobratlého, kterého [zahraješ|soupeř zahraje] později. Bezobratlým vyšší výdrž zůstane, i když bude krevetka poražená.' }],
        svetluska: [LANTERN],
        tarantule: [SLEEP],
        snek: [GROW],
        rumenice: [thorns(1)],
        dracek: [{ w: 'play', art: 'stat-utok', s: '{zahraj}, každý [tvor soupeře|tvůj tvor] ztratí 1 výdrž.', d: '{zahraj}, ztratí každý [tvor soupeře|tvůj tvor] na poli 1 výdrž, i skrytý.' }],
        fenix: [REBIRTH],
        bennu: [REBIRTH],
        robot: [HEAL_TWO],
        cinskydrak: [HEAL_TWO],
        noh: [{ w: 'play', art: 'rub', s: '{zahraj}, vrátí [soupeři|ti] do ruky vybraného tvora s cenou nejvýš 4 lucerny.', d: `{zahraj}, [vybereš tvora soupeře|vybere si tvého tvora] s cenou nejvýš 4 lucerny a ten se [vrátí soupeři|ti vrátí] do ruky. [Soupeř ho může zahrát znovu, ale musí ho znovu zaplatit.|Můžeš ho zahrát znovu, ale musíš ho znovu zaplatit.] Zvýšený útok a výdrž mu nezůstanou. Když už [má soupeř|máš] v ruce ${K.RULES.HAND_MAX} karet, vrácená karta se zahodí.` }],
        krtnik: [{
            art: 'stat-utok', s: 'Ve čtvrtém tahu po zahrání ztratí [hrdina soupeře|tvůj hrdina] 4 výdrže.',
            d: 'Když vydrží na poli, na začátku [tvého čtvrtého tahu|čtvrtého tahu soupeře] po zahrání ztratí [hrdina soupeře|tvůj hrdina] 4 výdrže a krtník přestane být skrytý. Stane se to jednou.',
            live: c => { const left = 4 - (c.tn || 0); return left === 1 ? 'Na začátku [tvého příštího tahu|příštího tahu soupeře] ztratí [hrdina soupeře|tvůj hrdina] 4 výdrže.' : left > 1 ? `Za ${left} [tvoje tahy|tahy soupeře] ztratí [hrdina soupeře|tvůj hrdina] 4 výdrže.` : ''; },
            lost: c => c.kd, off: '[Hrdina soupeře|Tvůj hrdina] už 4 výdrže ztratil. Podruhé se to nestane.'
        }],
        salamandra: [{ art: 'stat-utok', s: '{konec} ztratí každý [tvor soupeře|tvůj tvor] 1 výdrž.', d: '{konec} ztratí každý [tvor soupeře|tvůj tvor] na poli 1 výdrž, i skrytý.' }],
        garuda: [{ w: 'play', art: 'stat-utok', s: '{zahraj}, vybraný [tvor soupeře|tvůj tvor] ztratí 2 výdrže, plaz, obojživelník a ryba 3.', x: 'Po zahrání ztratí vybraný [tvor soupeře|tvůj tvor] 2 výdrže, plaz, obojživelník a ryba 3.', d: '{zahraj}, [vybereš|vybere si] jednoho [tvora soupeře|tvého tvora] a ten ztratí 2 výdrže. Když je to plaz, obojživelník nebo ryba, ztratí 3 výdrže.' }],
        aruna: [LANTERN],
        cikavac: [{ art: 'stat-vydrz', s: '{konec} vrátí [tvému hrdinovi|hrdinovi soupeře] 2 výdrže.', d: '{konec} vrátí [tvému hrdinovi|hrdinovi soupeře] 2 ztracené výdrže. Víc, než měl na začátku hry, mu nepřidá.' }],
        jednorozec: [{ w: 'play', art: 'stat-vydrz', s: '{zahraj}, vrátí se každému [tvému tvorovi|tvorovi soupeře] 2 výdrže.', d: '{zahraj}, vrátí se každému [tvému tvorovi|tvorovi soupeře] na poli 2 ztracené výdrže. Kdo žádnou neztratil, nedostane nic.' }],
        kokatrice: [{ calm: true, art: 'stav-spanek', s: 'Tvor, který na {nej} zaútočí, nesmí v příštím tahu útočit.', d: 'Tvor, který na {nej} zaútočí a zůstane na poli, nesmí {jeho} zaútočit.' }],
        jezura: [thorns(1)],
        mlok: [thorns(1)],
        barvirska: [thorns(1)],
        trojbarva: [hunt('bezob')],
        rohatka: [hunt('bezob')],
        yatagarasu: [{ w: 'play', art: 'stat-utok', s: '{zahraj}, mají [tvoji ostatní tvorové|ostatní tvorové soupeře] v tomhle tahu útok o 1 vyšší.', x: 'Po zahrání mají ostatní [tvoji|jeho] tvorové v tomhle tahu útok o 1 vyšší.', d: '{zahraj}, mají [tvoji ostatní tvorové|ostatní tvorové soupeře] na poli v tomhle tahu útok o 1 vyšší. Pro tvory, kteří přijdou na pole až po {nem}, to neplatí.' }]
    };

    // --- Pomůcky, Prostředí a Lsti. bonus = co se stane navíc nebo místo toho po správné odpovědi (s do panelu, d do detailu) ---
    const BOTH = ' Platí pro obě strany.';
    const listOf = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} a ${names[names.length - 1]}` : names[0] || '');
    const CARDS = {
        rybicka: { art: 'stat-utok', s: 'Vybraný [tvůj tvor|tvor soupeře] má útok o 2 vyšší až do konce hry.' },
        decka: { art: 'stat-vydrz', s: 'Vybraný [tvůj tvor|tvor soupeře] má výdrž o 3 vyšší až do konce hry.' },
        lekarnicka: {
            art: 'stat-vydrz', s: '[Tvému hrdinovi|Hrdinovi soupeře] vrátí 5 výdrží.', d: 'Vrátí [tvému hrdinovi|hrdinovi soupeře] 5 ztracených výdrží. Víc, než měl na začátku hry, mu nepřidá.',
            bonus: { s: 'každému [tvému|jeho] tvorovi vrátí 2 výdrže.', d: 'vrátí i každému [tvému|jeho] tvorovi na poli 2 ztracené výdrže.' }
        },
        lampicka: { art: 'stav-spanek', s: 'Vybraný [tvor soupeře|tvůj tvor] nesmí v příštím tahu útočit.', d: 'Vybraný [tvor soupeře|tvůj tvor] nesmí {jeho} zaútočit. V dalších tazích už zase smí.' },
        vitaminy: {
            art: 'stat-vydrz', s: 'Vybraný [tvůj tvor|tvor soupeře] má útok i výdrž o 1 vyšší až do konce hry.',
            bonus: { s: 'totéž i pro dalšího tvora.', d: 'má útok i výdrž o 1 vyšší ještě druhý [tvůj|jeho] tvor. Hra vybere sama toho nejsilnějšího.' }
        },
        paprika: { art: 'stat-utok', s: 'Vybraný [tvůj tvor|tvor soupeře] má v tomhle tahu útok o 2 vyšší a smí hned zaútočit.', d: 'Vybraný [tvůj tvor|tvor soupeře] má v tomhle tahu útok o 2 vyšší. Smí hned zaútočit na tvora i na hrdinu, i když přišel na pole teprve v tomhle tahu. Kdo v něm už zaútočil nebo zaútočit nesmí, tomu další útok nepřidá.' },
        sisky: { art: 'stat-utok', s: 'Vybraný [tvor soupeře|tvůj tvor] ztratí 2 výdrže.' },
        mapa: { art: 'rub', s: '[Vezmeš si|Soupeř si vezme] 2 karty z balíčku.' },
        lupa: { art: 'stav-lest', s: '[Uvidíš, jaké Lsti má soupeř nastražené|Soupeř uvidí, jaké Lsti máš nastražené], a [vezmeš si|vezme si] 1 kartu z balíčku.', d: '[Uvidíš, jaké Lsti má soupeř nastražené|Soupeř uvidí, jaké Lsti máš nastražené]. Lsti tím nezmizí a dál se spustí. Pak si [vezmeš|vezme] 1 kartu z balíčku.' },
        encyklopedie: { art: 'rub', s: '[Vezmeš si|Soupeř si vezme] 1 kartu z balíčku.', bonus: { s: '[vezmeš si|vezme si] 3 karty místo jedné.', d: '[vezmeš si|vezme si] z balíčku 3 karty místo jedné.' } },
        vichrice: { art: 'stat-utok', s: 'Každý [tvor soupeře|tvůj tvor] ztratí 2 výdrže.', d: 'Každý [tvor soupeře|tvůj tvor] na poli ztratí 2 výdrže, i skrytý.' },
        'teply-kamen': { art: 'lucerna-sviti', s: 'V příštím tahu [budeš mít|bude mít soupeř] o 1 lucernu víc.' },

        louka: { art: 'skupina-bezobratli', s: `Každý bezobratlý tvor má výdrž o 1 vyšší.${BOTH}`, d: `Každý bezobratlý tvor na poli má výdrž o 1 vyšší. Na kartě má znak brouka.${BOTH}` },
        jezirko: { art: 'stat-utok', s: `Kachna, labuť, ledňáček, axolotl, vážka, kapr koi, krevetka a Hydra mají útok o 1 vyšší.${BOTH}` },
        prales: {
            art: 'stat-utok', s: `Tvorové, kteří se umějí skrýt, mají útok o 1 vyšší.${BOTH}`,
            d: `Výreček, sovice sněžná, cetie, kivi, chameleon, tesařík, krtník, Lochneska a ptakopysk mají útok o 1 vyšší, i když zrovna nejsou skrytí.${BOTH}`
        },
        zidka: { art: 'skupina-plazi', s: `Každý plaz, obojživelník a ryba má útok o 1 vyšší.${BOTH}`, d: `Každý plaz, obojživelník a každá ryba na poli má útok o 1 vyšší. Na kartě má znak ještěrky.${BOTH}` },
        dub: { art: 'skupina-sovy', s: `Každá sova má výdrž o 1 vyšší.${BOTH}`, d: `Každá sova na poli má výdrž o 1 vyšší. Na kartě má znak sovy.${BOTH}` },
        skala: { art: 'stav-stit', s: `Když má tvor s Hlídkou ztratit výdrž, ztratí o 1 méně.${BOTH}` },
        kra: { art: 'stat-utok', s: `Všichni tvorové kromě tučňáka a sovice sněžné mají útok o 1 nižší.${BOTH}`, d: `Všichni tvorové na poli kromě tučňáka a sovice sněžné mají útok o 1 nižší. Tvor, kterému útok klesne na 0, zaútočit nemůže.${BOTH}` },
        sopka: { art: 'stat-utok', s: 'Na konci každého tahu ztratí každý tvor na poli 1 výdrž, tvůj i soupeřův.', d: 'Na konci tvého tahu i na konci tahu soupeře ztratí každý tvor na poli 1 výdrž, tvůj i soupeřův. Tučňák ji neztratí a neztratí ji ani tvor, který umí ztrátu výdrže odvrátit nebo zmenšit.' },
        // Prostředí za vychovaného božského tvora (oddíl 180)
        zrod: { art: 'stav-stit', s: `Každý tvor na poli má výdrž o 1 vyšší.${BOTH}` },
        svitani: { art: 'rub', s: 'Kdo na začátku svého tahu odpoví správně, vezme si z balíčku o 1 kartu víc. Platí pro tebe i pro soupeře.', d: 'Kdo na začátku svého tahu odpoví správně, vezme si z balíčku 2 karty místo jedné. Platí pro tebe i pro soupeře. Kdo už má balíček prázdný, kartu navíc si nebere.' },
        cesta: { art: 'efekt-leceni', s: 'Na konci tvého tahu dostane každý tvůj zraněný tvor zpět 1 výdrž. Na konci tahu soupeře totéž platí pro jeho tvory.' },

        ostruzini: { art: 'stat-utok', s: 'Když [soupeř zaútočí, jeho tvor|zaútočíš, tvůj tvor] ještě před útokem ztratí 3 výdrže.', d: 'Když [soupeř zaútočí, jeho tvor|zaútočíš, tvůj tvor] ještě před útokem ztratí 3 výdrže. Když ho to porazí, k útoku už nedojde.' },
        'mrtvy-brouk': { icon: 'shield-check', s: 'Když má být [v tahu soupeře tvůj tvor|ve tvém tahu tvor soupeře] poražený, zůstane na poli s 1 výdrží.', d: 'Když má být [v tahu soupeře tvůj tvor|ve tvém tahu tvor soupeře] poražený, zůstane na poli s 1 výdrží. Zachrání prvního, komu se to stane. Fénix, který se poprvé vrátí sám, ji nespotřebuje.' },
        ukryt: { icon: 'shield-check', s: 'Když [soupeř zaútočí na tvého tvora|zaútočíš na tvora soupeře], útok mine a nikdo výdrž neztratí.' },
        'varovne-barvy': { art: 'stat-utok', s: 'Když [soupeř zaútočí, jeho tvor|zaútočíš, tvůj tvor] po útoku ztratí 2 výdrže.', d: 'Když [soupeř zaútočí, jeho tvor|zaútočíš, tvůj tvor] po útoku ztratí 2 výdrže navíc k těm, které ztratil v boji. Když ho porazí už boj, Lest počká na další útok.' },
        'kukacci-vejce': { art: 'karta-kuratko', s: 'Když [soupeř zahraje tvora, dostaneš|zahraješ tvora, soupeř dostane] do ruky kartu Kuřátko s útokem 1 a výdrží 1.', d: `Když [soupeř zahraje tvora, dostaneš|zahraješ tvora, soupeř dostane] do ruky kartu Kuřátko. Stojí 1 lucernu, má útok 1 a výdrž 1. Když už [máš|má soupeř] v ruce ${K.RULES.HAND_MAX} karet, Kuřátko se zahodí.` },
        hejno: { art: 'karta-vrabec', s: 'Když [soupeř zaútočí na tvého hrdinu|zaútočíš na hrdinu soupeře], přiletí 2 vrabci a útok zasáhne jednoho z nich.', d: 'Když [soupeř zaútočí na tvého hrdinu|zaútočíš na hrdinu soupeře], přiletí na [tvé|jeho] pole 2 vrabci s útokem 1 a výdrží 1. Útok zasáhne prvního z nich místo hrdiny. Když je na [tvém poli|poli soupeře] jen jedno volné místo, přiletí jeden vrabec. Když není žádné, Lest počká na další útok.' },
        ozvena: { icon: 'ban', s: 'Když [soupeř zahraje|zahraješ] Pomůcku, ta Pomůcka neudělá nic.', d: 'Když [soupeř zahraje|zahraješ] Pomůcku, ta Pomůcka neudělá nic. Lucerny za ni [soupeř zaplatí|zaplatíš] a karta zmizí.' },
        mlha: { art: 'stav-spanek', s: 'Když [soupeř zahraje tvora|zahraješ tvora], ten tvor nesmí v příštím tahu útočit.', d: 'Když [soupeř zahraje tvora|zahraješ tvora], ten tvor nesmí {jeho} zaútočit. Tvor, který smí útočit hned po zahrání, ale v tahu, kdy přišel, ještě zaútočit může.' }
    };
    // --- Vejce (85.34): stejné věty pro všechny vzácnosti, liší se jen slovo pro vzácnost a počet druhů. Vylíhnout se může kdokoli
    // z nich, proto tu nesmí být ani náznak, že vejce patří určitému druhu ---
    const EGG_TIER = { B: 'běžný', V: 'vzácný', S: 'super vzácný', L: 'legendární' };
    const EGGS = Object.fromEntries(K.EGG_IDS.map(id => {
        const who = `náhodný ${EGG_TIER[K.EGGS[id].t]} tvor`;
        return [id, [
            {
                icon: 'egg', s: `[Když v příštím tahu odpovíš správně|Když soupeř v příštím tahu odpoví správně], vylíhne se z něj ${who}. Jinak se vylíhne o tah později.`,
                x: `[Když v příštím tahu odpovíš správně|Když soupeř v příštím tahu odpoví správně], vylíhne se z něj ${who}. Jinak až o tah později.`,
                d: `Když [v příštím tahu správně odpovíš|soupeř v příštím tahu správně odpoví] na otázku, hned se z něj vylíhne ${who}. Po špatné odpovědi se vylíhne až o tah později.`,
                live: c => (c.eg >= K.RULES.EGG_WAIT - 1 ? `[Ve tvém příštím tahu|V příštím tahu soupeře] se z něj vylíhne ${who}, i když [odpovíš|odpoví] špatně.` : '')
            },
            { icon: 'dices', s: '', d: `Druh vybere náhoda až při líhnutí. Možností je ${K.eggPool(id).length} a patří k nim i druhy, které už [máš|má soupeř] v balíčku.` },
            { icon: 'swords', s: '', d: 'Vylíhlý tvor má základní útok a výdrž svého druhu a smí hned zaútočit. Účinky, které nastanou, když kartu [zahraješ|soupeř zahraje] z ruky, u něj nenastanou.' }
        ]];
    }));
    // Odpočet na kartě vejce na poli: { ripe (v příštím tahu svého hráče se vylíhne určitě), text }. now = jeho hráč právě vybírá okruh nebo
    // odpovídá, takže zralé vejce praskne hned potom
    const hatchTime = (card, now = false) => {
        const left = K.RULES.EGG_WAIT - (card.eg || 0);
        return left > 1 ? { ripe: false, text: `do ${left} tahů` } : { ripe: true, text: now ? 'po odpovědi' : 'příští tah' };
    };
    const KINDS = {
        pomucka: { title: 'Pomůcka', s: 'Účinek nastane hned a karta pak zmizí.' },
        prostredi: { title: 'Prostředí', s: 'Leží uprostřed a platí, dokud někdo nezahraje jiné Prostředí.' },
        lest: { title: 'Lest', s: '[Soupeř nevidí, o jakou Lest jde. V jeho tahu se jednou sama spustí a pak zmizí.|Ve tvém tahu se jednou sama spustí a pak zmizí.]' },
        vejce: {
            title: 'Vejce', s: `Leží na poli, zabere jedno ze ${K.RULES.BOARD_MAX} míst a neútočí. V balíčku smí být jen jedno vejce.`,
            more: 'Není to tvor, takže na něj žádná karta ani schopnost nepůsobí. [Když mu soupeř útokem ubere|Když mu útokem ubereš] všechnu výdrž, rozbije se a nic se z něj nevylíhne.'
        }
    };

    const AMPHIBIANS = ['axolotl', 'mlok', 'rosnicka', 'strasna', 'dvoubarva', 'barvirska', 'trojbarva', 'rohatka'];
    const FISH = ['konik', 'koi'];
    const groupLabel = (id) => (AMPHIBIANS.includes(id) ? 'Obojživelník' : FISH.includes(id) ? 'Ryba' : GROUP[(K.SPECIES[id] || K.TOKENS[id]).g].one);
    // Položka smí být sama výčet („plaz, obojživelník nebo ryba“): rozdělí se, ať nevznikne „sova nebo plaz, obojživelník nebo ryba“
    const either = (items) => { const list = items.flatMap(x => x.split(/, | nebo /)); return list.length > 1 ? `${list.slice(0, -1).join(', ')} nebo ${list[list.length - 1]}` : list[0] || ''; };
    // Koho druh loví (útok o 1 vyšší) a kdo loví jeho, podle stejných pravidel jako Duel.rules.lovOf
    const preyOf = (id) => { const d = K.SPECIES[id] || K.TOKENS[id]; return d ? [...new Set([...K.GROUPS[d.g].prey, ...((d.ab && d.ab.hunt) || [])])] : []; };
    const huntersOf = (id) => { const d = K.SPECIES[id] || K.TOKENS[id]; return d ? [...new Set([...K.GROUP_IDS.filter(g => K.GROUPS[g].prey.includes(d.g)), ...((d.ab && d.ab.preyTo) || [])])] : []; };

    const isCreature = (id) => Boolean(K.SPECIES[id] || K.TOKENS[id]);
    const onBoard = (card) => Number.isFinite(card.a) && Number.isFinite(card.h);

    // --- Bonus za správnou odpověď ---
    // brief = nejkratší znění do panelu, kde je víc bonusů najednou
    const bonusParts = (v, foe, brief = false) => {
        const parts = [];
        const same = v.atk && v.atk === v.hp;
        if (same) parts.push(`útok i výdrž o ${v.atk} vyšší`);
        else if (v.atk && v.hp) parts.push(`útok o ${v.atk} a výdrž o ${v.hp} vyšší`);
        else if (v.atk) parts.push(`útok o ${v.atk} vyšší`);
        else if (v.hp) parts.push(`výdrž o ${v.hp} vyšší`);
        const more = [];
        if (v.draw) more.push(`${foe ? 'soupeř si vezme' : 'vezmeš si'} ${karty(v.draw)} z balíčku`);
        if (v.heroHp) more.push(brief ? `hrdinovi ${vydrze(v.heroHp)}` : `${foe ? 'hrdina soupeře' : 'tvůj hrdina'} dostane ${vydrze(v.heroHp)}`);
        return { stats: parts[0] || '', more };
    };
    const vedOf = (card) => (K.SPECIES[card.id] ? Duel.vedeniOf(card) : null);

    // --- Výchova z Hnízda (oddíl 136) ---
    // Posílení jídlem podle písmena na kartě (RULES.BODY a BODY_OLD): name = nadpis řádku, s = věta do profilu, d = věta do detailu karty,
    // on a off = na poli, když odpověď byla správná a když nebyla (WHY = proč)
    const WHY = { on: '[tvoje odpověď byla správná|soupeř odpověděl správně]', off: '[tvoje odpověď byla špatná|soupeř odpověděl špatně]' };
    const WHEN = 'když {ho} [zahraješ|soupeř zahraje] v tahu se správnou odpovědí';
    const BODY = {
        a2: { name: 'Posílený útok', art: 'stat-utok', s: 'Útok o 2 vyšší.', d: 'Útok o 2 vyšší.', on: 'Útok o 2 vyšší.', off: 'Útok o 2 vyšší.' },
        h2: {
            name: 'Posílená výdrž', art: 'stat-vydrz', s: 'Výdrž o 2 vyšší, a když {ho} zahraješ po správné odpovědi, o 4.', d: `Výdrž o 2 vyšší, a ${WHEN}, o 4.`,
            on: `Výdrž o 4 vyšší, protože ${WHY.on}.`, off: `Výdrž o 2 vyšší. O další 2 ne, protože ${WHY.off}.`
        },
        o2: {
            name: 'Posílený útok i výdrž', art: 'stat-utok', s: 'Útok i výdrž o 1 vyšší, a když {ho} zahraješ po správné odpovědi, tvůj hrdina dostane 1 výdrž.',
            d: 'Útok i výdrž o 1 vyšší, a když {ho} [zahraješ|soupeř zahraje] po správné odpovědi, [tvůj hrdina|jeho hrdina] dostane 1 výdrž.',
            on: `Útok i výdrž o 1 vyšší. [Tvůj hrdina|Hrdina soupeře] dostal 1 výdrž, protože ${WHY.on}.`, off: `Útok i výdrž o 1 vyšší. [Tvůj hrdina|Hrdina soupeře] výdrž nedostal, protože ${WHY.off}.`
        },
        // Hra rozehraná před 29. 12. 2026
        a: { name: 'Posílený útok', art: 'stat-utok', s: 'Útok o 1 vyšší.', d: 'Útok o 1 vyšší.', on: 'Útok o 1 vyšší.', off: 'Útok o 1 vyšší.' },
        h: {
            name: 'Posílená výdrž', art: 'stat-vydrz', s: 'Výdrž o 1 vyšší, a když {ho} zahraješ po správné odpovědi, o 2.', d: `Výdrž o 1 vyšší, a ${WHEN}, o 2.`,
            on: `Výdrž o 2 vyšší, protože ${WHY.on}.`, off: `Výdrž o 1 vyšší. O další 1 ne, protože ${WHY.off}.`
        }
    };
    // Naučená schopnost: does = co udělá po správné odpovědi (pokračování věty „když ho zahraješ po správné odpovědi,“), more = věta navíc, x = totéž do
    // krátkého textu karty, brief = nejkratší znění. Druh, který by z ní nic neměl, protože to umí sám (Duel.swapOf), má náhradu
    const SHIELDED = vydrze(K.RULES.SKILLS.b.shield);
    const SKILL = {
        r: { name: 'Rychlost', does: 'smí zaútočit hned', x: 'smí hned zaútočit', brief: 'smí hned zaútočit' },
        l: { name: 'Lov', does: '[tvor soupeře|tvůj tvor] s nejvyšším útokem ztratí 1 výdrž', more: 'Skrytého tvora nenajde.', brief: 'Lov' },
        s: { name: 'Uspávání', does: '[tvor soupeře|tvůj tvor] s nejvyšším útokem nesmí v příštím tahu útočit', more: 'Když nemá koho uspat, má výdrž o 1 vyšší {sam}. Skrytého tvora nenajde.', brief: 'Uspávání' },
        p: { name: 'Pomoc', does: 'ostatní [tvoji tvorové|tvorové soupeře] na poli mají výdrž o 1 vyšší', more: 'Když tam žádný není, má ji o 1 vyšší {sam}.', x: 'ostatní [tvoji tvorové|tvorové soupeře] mají výdrž o 1 vyšší', brief: 'Pomoc' },
        b: { name: 'Ochrana', does: `štít {mu} [v příštím tahu soupeře|ve tvém příštím tahu] jednou zachrání až ${SHIELDED}`, more: `Místo ${K.RULES.SKILLS.b.shield + 2} ztratí 2, místo ${K.RULES.SKILLS.b.shield} neztratí nic.`, brief: 'Ochrana' },
        c: { name: 'Léčení', does: `vrátí [tvému hrdinovi|hrdinovi soupeře] ${vydrze(K.RULES.SKILLS.c.heal)}`, more: 'Když hrdinovi žádná nechybí, má výdrž o 1 vyšší {sam}.', brief: 'Léčení' }
    };
    // Ochrana na poli: dokud štít má (sh z enginu), a když už ho nemá. short = krátký text karty, titulek symbolu a popis pro čtečku
    const SHIELD = { short: `Štít {mu} jednou zachrání až ${SHIELDED}.`, on: `Má štít, který {mu} jednou zachrání až ${SHIELDED}. Zmizí nejpozději na začátku [tvého příštího tahu|příštího tahu soupeře].`, off: 'Štít už zmizel.' };
    const shieldLine = (card, foe) => (onBoard(card) && card.sh ? say(SHIELD.short, card.id, foe) : '');
    // Schopnost, která neměla co dělat a pomohla tvorovi samotnému: Pomoc bez dalšího tvora na poli, Uspávání bez cíle, Léčení plného hrdiny
    const INSTEAD = { s: 'nemá koho uspat, výdrž o 1 vyšší má {sam}', p: 'na poli jiný tvor není, výdrž o 1 vyšší má {sam}', c: 'hrdinovi žádná výdrž nechybí, o 1 vyšší ji má {sam}' };
    const SWAP = { r: { does: 'má útok o 1 vyšší', more: 'Zaútočit hned smí vždycky.' } };
    // Rychlost u druhů, které hned útočí jinak než ostatní: výpad smí jen na tvory a šnek na hrdinu neútočí nikdy
    const rushOf = (id) => { const kw = (K.SPECIES[id] || { kw: [] }).kw; return kw.includes('noface') ? { ...SKILL.r, more: 'Na hrdinu ani teď.' } : kw.includes('vypad') ? { ...SKILL.r, does: 'smí hned zaútočit i na hrdinu', x: 'smí hned zaútočit i na hrdinu' } : SKILL.r; };
    const skillFor = (sk, id) => (!SKILL[sk] ? null : Duel.swapOf({ id, own: true, sk }) ? { ...SKILL[sk], ...SWAP[sk], swap: true } : sk === 'r' ? rushOf(id) : SKILL[sk]);
    // Pro návod a Hnízdo: t = písmeno výchovy z Hnízda (a, h, V), vždy podle dnešních pravidel. Bez druhu je místo zájmena slovo tvor
    const nestBody = (t) => BODY[K.RULES.BODY_FROM_NEST[t]];
    const bodyName = (t) => (nestBody(t) ? nestBody(t).name : '');
    const bodyText = (t, id = '', sex = '') => { const x = nestBody(t); return x ? id ? say(x.s, id, false, sex) : x.s.replace('{ho}', 'tvora') : ''; };
    const skillText = (sk, id, sex = '') => { const x = skillFor(sk, id); return x ? say(`Když {ho} zahraješ po správné odpovědi, ${x.does}.${x.more ? ` ${x.more}` : ''}`, id, false, sex) : ''; };
    // Popisek ve chvíli, kdy schopnost zapůsobí: { name, text }. alone = náhrada (INSTEAD), healed = kolik výdrže Léčení opravdu vrátilo
    const skillDone = (sk, id, foe, alone = false, healed = 0) => { const x = skillFor(sk, id); return x ? { name: x.name, text: say(alone ? INSTEAD[sk] : healed ? `vrátí [tvému hrdinovi|hrdinovi soupeře] ${vydrze(healed)}` : x.does, id, foe) } : null; };
    // Řádky do detailu karty. Na poli (vd z enginu: 1 = zahraný po správné odpovědi, 0 = po špatné) řeknou, jak to dopadlo
    const raisedRows = (card, foe) => {
        const [body, skill] = [Duel.bodyOf(card) && BODY[card.vy], Duel.skillOf(card) && skillFor(card.sk, card.id)];
        const known = onBoard(card) && !card.ht && card.vd !== undefined ? (card.vd ? 'on' : 'off') : '';
        const rows = [];
        if (body) rows.push({ title: body.name, text: say(body[known || 'd'], card.id, foe), art: body.art, vy: card.vy });
        if (skill) {
            const shield = known && card.sk === 'b' ? (card.sh ? 'on' : 'off') : '';
            const text = known === 'off' ? `Tentokrát ne, protože ${WHY.off}.` : shield ? SHIELD[shield] : known && skill.swap ? `Útok o 1 vyšší, protože ${WHY.on}. ${skill.more}` : `${cap(WHEN)}, ${skill.does}.${skill.more ? ` ${skill.more}` : ''}`;
            // Schopnost, která už proběhla, je zašedlá. Rychlost platí ještě v tahu, kdy ho hráč zahrál (rt), Ochrana, dokud má štít
            rows.push({ title: skill.name, text: say(text, card.id, foe), sk: card.sk, off: known === 'off' || Boolean(known && !skill.swap && !(card.sk === 'r' && card.rt) && shield !== 'on') });
        }
        return rows;
    };
    // Naučená schopnost do krátkého textu karty z ruky: brief = kratší znění, '' = schopnost nemá nebo je v číslech bonusu (náhrada)
    const skillShort = (card, foe, brief) => { const x = Duel.skillOf(card) ? skillFor(card.sk, card.id) : null; return x && !x.swap ? say(brief ? x.brief : x.x || x.does, card.id, foe) : ''; };
    // Bonus samotného druhu: u vychovaného tvora bez čísel z výchovy (ta má vlastní řádky), u staré karty se vším všudy
    const ownBonus = (card) => (Duel.isRaised(card) ? (K.SPECIES[card.id].ab || {}).vedeni || null : vedOf(card));

    const bonusShort = (card, foe, brief = false) => {
        const d = CARDS[card.id];
        if (d) return d.bonus ? say(`Bonus za správnou odpověď: ${d.bonus.s}`, card.id, foe) : '';
        const { stats, more } = bonusParts(vedOf(card) || {}, foe, brief);
        const all = [stats, ...more, skillShort(card, foe, brief)].filter(Boolean);
        return all.length ? `Bonus za správnou odpověď: ${all.length > 2 ? `${all.slice(0, -1).join(', ')} a ${all[all.length - 1]}` : all.join(' a ')}.` : '';
    };
    const bonusLong = (card, foe) => {
        const d = CARDS[card.id];
        const when = `Když kartu [zahraješ|soupeř zahraje] v tahu, ve kterém správně [odpovíš|odpoví] na otázku, `;
        if (d) return d.bonus ? say(when + d.bonus.d, card.id, foe) : '';
        const v = ownBonus(card);
        if (!v) return '';
        const { stats, more } = bonusParts(v, foe);
        const text = [stats ? `má ${stats} až do konce hry` : '', ...more].filter(Boolean).join(' a ');
        // Vychovaný tvor má tutéž podmínku i u naučené schopnosti: stejná kratší slova, ať se detail vejde na nízký displej
        const cond = Duel.isRaised(card) ? cap(WHEN) : '{zahraj} v tahu, ve kterém správně [odpovíš|odpoví] na otázku';
        return say(`${cond}, ${text}.${v.heroHp ? ' Může mít i víc výdrže než na začátku hry.' : ''}`, card.id, foe);
    };
    // Co bonus udělal, když už tvor stojí na poli (vd z enginu: 1 nastal, 0 nenastal). Bez vd (starší uložená hra) se neví, platí obecná věta
    const bonusDone = (card, foe, v = vedOf(card)) => {
        if (!v || card.vd === undefined) return '';
        const answer = `${foe ? 'Soupeř odpověděl' : 'Tvoje odpověď byla'} ${card.vd ? (foe ? 'správně' : 'správná') : foe ? 'špatně' : 'špatná'}, proto `;
        if (!card.vd) return `${answer}bonus nenastal.`;
        const { stats } = bonusParts(v, foe);
        const done = [
            stats ? `má tahle karta ${stats} až do konce hry` : '',
            v.heroHp ? `${foe ? 'hrdina soupeře' : 'tvůj hrdina'} dostal ${vydrze(v.heroHp)}` : ''
        ].filter(Boolean);
        if (v.draw) done.push(foe ? `${done.length ? 'soupeř ' : ''}si vzal ${karty(v.draw)} z balíčku` : `dostáváš ${karty(v.draw)} z balíčku`);
        return `${answer}${done.join(' a ')}.`;
    };
    // Kolik z bonusu je za hvězdičky talentu (karta ze hry rozehrané před výchovou, ★★ a ★★★)
    const starBonus = (card) => {
        const s = K.SPECIES[card.id];
        if (!s || !card.own || !(card.st > 1) || Duel.isRaised(card)) return '';
        const bonus = (s.stars && s.stars[card.st]) || K.RULES.STARS[card.st] || {};
        const { stats, more } = bonusParts(bonus.vedeni || {}, false);
        return [stats, ...more].filter(Boolean).join(' a ');
    };
    const starLine = (card) => {
        const text = starBonus(card);
        return text ? `${cap(text)} je za ${card.st} hvězdičky talentu.` : '';
    };

    // --- Skládání ---
    // Věty karty v pořadí: vlastnosti, účinky. Každá { text, art, icon, title, w, off }. calm = platí, jen když se tvor brání, takže
    // u odkrytého teď neplatí, open = znění detailu pro odkrytého tvora, u kterého neplatí jen část věty
    const partsOf = (card, { foe = false, long = false } = {}) => {
        const board = onBoard(card);
        const out = [];
        const push = (part, extra = {}) => {
            const over = board && part.lost && part.lost(card);
            const live = board && part.live && !over ? part.live(card) : '';
            const text = over ? part.off : live || (long ? (board && card.op && part.open) || (part.d === undefined ? part.s : part.d) : part.s);
            if (text) out.push({ text: say(text, card.id, foe), brief: say((!over && !live && part.x) || text, card.id, foe), art: part.art || '', icon: part.icon || '', title: part.name ? say(part.name, card.id, foe) : '', w: part.w || '', off: Boolean(over || (board && card.op && part.calm)), ...extra });
        };
        if (isCreature(card.id)) {
            const base = (K.SPECIES[card.id] || K.TOKENS[card.id]).kw || [];
            const now = Array.isArray(card.kw) ? card.kw : base;
            for (const id of [...new Set([...base, ...now])]) {
                const trait = TRAITS[id];
                if (!trait) continue;
                if (now.includes(id)) push(trait, { trait: id });
                else if (trait.off) push({ ...trait, name: '', s: trait.off, d: trait.off }, { off: true });
            }
            (EFFECTS[card.id] || []).forEach((part, i) => push(part, { i }));
        } else if (EGGS[card.id]) for (const part of EGGS[card.id]) push(part);
        else if (CARDS[card.id]) push(CARDS[card.id], { main: true });
        return out;
    };
    // Krátký text (panel, dlaždice, ukázka karty, popis pro čtečku). Na poli jen to, co ještě platí
    // Kolik znaků se vejde na 3 řádky panelu na šířce 360 px. Delší text použije kratší znění vět, které ho mají (x)
    const ROOM = 116;
    // Vlastní tvor má k tomu ještě bonus z výchovy: až sem panel naroste, delší text řekne naučenou schopnost jen jménem
    const ROOM_MAX = 190;
    const DONE = 'Účinek téhle karty už proběhl.';
    const NONE = 'Nemá žádnou zvláštní schopnost.';
    // Tvor vylíhlý z vejce (na poli příznak ht): nikdo ho nezahrál, takže účinky při zahrání u něj nenastaly
    const HATCHED = 'Účinek téhle karty nastane, jen když ji [zahraješ|soupeř zahraje] z ruky.';
    const HATCHED_LONG = 'Vylíhl{a} se z vejce. Účinky, které nastanou, když kartu [zahraješ|soupeř zahraje] z ruky, tentokrát nenastaly.';
    const short = (card, { foe = false } = {}) => {
        if (!isCreature(card.id) && !CARDS[card.id] && !EGGS[card.id]) return '';
        const board = onBoard(card);
        const all = partsOf(card, { foe }).filter(p => !p.off);
        const parts = all.filter(p => !(board && p.w === 'play'));
        const join = (key, brief) => [...parts.map(p => p[key]), board ? shieldLine(card, foe) : bonusShort(card, foe, brief)].filter(Boolean).join(' ');
        const text = join('text');
        if (text) return text.length <= ROOM ? text : join('brief').length <= ROOM_MAX ? join('brief') : join('brief', true);
        if (!board || !(all.length || vedOf(card) || Duel.skillOf(card))) return NONE;
        return card.ht ? say(HATCHED, card.id, foe) : (!all.length && bonusDone(card, foe)) || DONE;
    };
    // Tvor odkrytý po útoku na hrdinu (85.44, příznak op z enginu). Krátce pro čtečku, dlouze do detailu karty
    const openLine = (card, foe, long) => (!card.op ? '' : say(long
        ? 'Je {odkryty}, protože zaútočil{a} na [hrdinu soupeře|tvého hrdinu]. Do [tvého příštího tahu|příštího tahu soupeře] se nebrání, takže kdo na {nej} zaútočí, neztratí nic. Smí to i právě zahraný tvor.'
        : 'Je {odkryty} a nebrání se.', card.id, foe));
    // Co porážka tvora na poli stojí jeho hrdinu (85.44). loss = kolik výdrže podle hry, za kuřátko a vrabce z hejna hrdina neztratí nic
    const lossLine = (card, foe) => say(card.tok || K.TOKENS[card.id] ? 'Za {nej} [tvůj hrdina|hrdina soupeře] výdrž neztratí.' : `Když {ho} [soupeř porazí|porazíš], ztratí [tvůj hrdina|hrdina soupeře] ${vydrze(card.loss)}.`, card.id, foe);
    // Detail: bloky { key, title, rows: [{ text, art, icon, title, off, stars, groups, own }] }, own = výhoda jen druhu (terč)
    const blocks = (card, { foe = false } = {}) => {
        const out = [];
        const board = onBoard(card);
        const creature = isCreature(card.id);
        const kind = Duel.rules.kindOf(card.id);
        const rows = partsOf(card, { foe, long: true }).map(p => (board && p.w === 'play' ? { ...p, off: true } : p));
        if (card.ht && (rows.some(row => row.w === 'play') || vedOf(card))) rows.unshift({ text: say(HATCHED_LONG, card.id, foe), art: '', icon: 'egg' });
        if (creature && (card.na || card.frz > 0)) {
            const text = card.na ? 'V tomhle tahu nesmí zaútočit.' : say('[Ve tvém příštím tahu|V příštím tahu soupeře] nesmí zaútočit.', card.id, foe);
            rows.unshift({ text, art: 'stav-spanek' });
        }
        if (creature && card.op) rows.unshift({ text: openLine(card, foe, true), art: 'stav-stit', open: true });
        const raised = creature ? raisedRows(card, foe) : [];
        if (!rows.length && creature && !vedOf(card) && !raised.length) rows.push({ text: NONE, art: '', icon: 'minus' });
        if (rows.length) out.push({ key: 'umi', title: creature ? 'Co umí' : 'Co udělá', rows });
        // Na poli bonus řekne, jestli nastal a co udělal (vylíhlého tvora nikdo nezahrál, tam to říká věta o vylíhnutí)
        const known = board && !card.ht ? bonusDone(card, foe, creature ? ownBonus(card) : null) : '';
        const bonus = known || (card.ht ? '' : bonusLong(card, foe));
        if (bonus) {
            const star = starLine(card);
            out.push({ key: 'bonus', title: 'Bonus za správnou odpověď', rows: [{ text: bonus, art: 'typ-vedeni', off: board && !known }, ...(star ? [{ text: star, stars: card.st }] : [])] });
        }
        if (raised.length) out.push({ key: 'vychova', title: 'Výchova z Hnízda', rows: raised });
        if (creature) {
            // Druh s vlastní výhodou má dva řádky: co umí celá jeho skupina a co navíc on (dotaz uživatele 23. 12. 2026 k ještěrce)
            const { g, ab = {} } = K.SPECIES[card.id] || K.TOKENS[card.id];
            const own = (key) => (ab[key] || []).filter(x => !(key === 'hunt' ? K.GROUPS[g].prey : K.GROUP_IDS.filter(y => K.GROUPS[y].prey.includes(g))).includes(x));
            const loses = (groups) => say(`Když na {nej} zaútočí ${either(groups.map(x => GROUP[x].kdo))}, ztratí o 1 výdrž víc.`, card.id, foe);
            const [prey, extra, hunters, enemies] = [K.GROUPS[g].prey, own('hunt'), K.GROUP_IDS.filter(x => K.GROUPS[x].prey.includes(g)), own('preyTo')];
            out.push({
                key: 'silny', title: 'Silnější proti', rows: [
                    { groups: prey, text: `Když zaútočí na ${either(prey.map(x => GROUP[x].na))}, ubere mu o 1 výdrž víc.${extra.length ? ` Umí to ${GROUP[g].kazdy}.` : ''}` },
                    ...(extra.length ? [{ groups: extra, own: true, text: `Tenhle druh to umí i proti ${either(extra.map(x => GROUP[x].proti))}.` }] : [])
                ]
            });
            const weak = [
                ...(hunters.length ? [{ groups: hunters, text: loses(hunters) }] : []),
                ...(enemies.length ? [{ groups: enemies, text: loses(enemies) }] : [])
            ];
            if (weak.length) out.push({ key: 'slaby', title: 'Slabší proti', rows: weak });
            if (board && card.loss) out.push({ key: 'ztrata', title: '', rows: [{ text: lossLine(card, foe), art: 'stat-vydrz' }] });
        } else if (KINDS[kind]) {
            const row = (text) => ({ text: say(text, card.id, foe), art: { pomucka: 'typ-vedeni', prostredi: 'typ-prostredi', lest: 'typ-lest' }[kind] || '', icon: kind === 'vejce' ? 'egg' : '' });
            out.push({ key: 'druh', title: KINDS[kind].title, rows: [KINDS[kind].s, KINDS[kind].more].filter(Boolean).map(row) });
        }
        return out;
    };

    // --- Hrdina hráče (85.38) ---
    // Co hrdina ovlivňuje: tři řádky pro okno Tvůj hrdina, klepnutí na hrdinu ve hře a návod. stats = heroStats z duel-hnizdo.js,
    // nejvyšší výdrž se bere z pravidel. Řádky platí před hrou i v ní, proto mluví o začátku hry a o každém tahu
    const rady = (n) => count(n, 'rada', 'rady', 'rad');
    const heroRows = ({ hp, advice, right, rightObor, obory, owl }) => {
        const one = obory.length === 1;
        const always = (n) => `Mudrlant má vždycky ${n}.`;
        const same = `Soupeř má stejnou. Kdo hru začíná, má o\u00a0${K.RULES.FIRST_HP} víc.`;
        return [
            { id: 'vydrz', title: `Výdrž ${hp}`, text: `${owl ? always(hp) : `Zvyšuje ji Pouto, nejvýš na ${Duel.heroHpOf(5)}.`} ${same}` },
            { id: 'rady', title: `${rady(advice)} za hru`, text: `${owl ? always(advice) : 'Počet i přesnost zvyšuje Moudrost.'} Dobrých je ${right}\u00a0%${obory.length ? `, v\u00a0jeho ${one ? 'oboru' : 'oborech'} ${rightObor}\u00a0%` : ''}.` },
            obory.length
                ? { id: 'obory', title: `${one ? 'Obor' : 'Obory'}: ${obory.join(', ')}`, text: `Dokud v ${one ? 'něm' : 'nich'} zbývají okruhy, je z ${one ? 'něj' : 'nich'} jeden ze tří v tahu.` }
                : { id: 'obory', title: 'Žádný obor', text: 'Místo jeho okruhu ti hra nabídne jiný.' }
        ];
    };

    // --- Pevné mezery ---
    // Jednopísmenná předložka nebo spojka nezůstane sama na konci řádku a číslo se neoddělí od slova, ke kterému patří
    const LOWER = 'a-záčďéěíňóřšťúůýž';
    const LETTER = new RegExp(`^[${LOWER}]`, 'i');
    const ALONE = /(^|[\s„(])((?:[aikosuvz] )+)(?=\S|$)/gi;
    const NUMBER = new RegExp(`(\\d) (?=[${LOWER}\\d])`, 'gi');
    const ORDER = new RegExp(`(\\d\\.) (?=[${LOWER}])`, 'g'); // „v 2. kole“, po větě s číslem na konci je velké písmeno
    const glue = (text) => String(text).replace(ALONE, (all, before, words) => before + words.replace(/ /g, '\u00a0')).replace(NUMBER, '$1\u00a0').replace(ORDER, '$1\u00a0');
    // Totéž pro celý kus HTML, i když je číslo ve značce a slovo za ní. Mění se jen text, který je vidět, popisky pro čtečku a ostatní
    // vlastnosti značek zůstanou, jak jsou. Volá se až tam, kde se HTML vkládá do stránky, takže věty v kódu a v testech mají obyčejné mezery
    const glueHtml = (html) => {
        let digit = false;
        return String(html).replace(/<(?:[^<>"']|"[^"]*"|'[^']*')*>|[^<]+/g, (part) => {
            if (part[0] === '<') return part;
            const text = digit && part[0] === ' ' && LETTER.test(part.slice(1)) ? `\u00a0${glue(part.slice(1))}` : glue(part);
            digit = /\d$/.test(part);
            return text;
        });
    };

    return { glue, glueHtml, TRAITS, EFFECTS, CARDS, EGGS, hatchTime, KINDS, GROUP, genderOf, say, groupLabel, preyOf, huntersOf, vydrze, karty, rady, heroRows, listOf, partsOf, vedOf, short, openLine, lossLine, blocks, bodyName, bodyText, skillText, skillDone, shieldLine, starBonus, starLine };
});
