// Hnízdo: péče a nemoci podle skupiny tvora (docs/sovicka/150-ryba-kreveta-dinosauri.md). Texty nemocí a péče vznikly pro sovy: svědění
// peří, sucho v krku, napojení z misky, odlet do lesa. Tady je oprava pro celé skupiny, ne pro jednotlivé druhy:
//   'pero' = sova, pták a tvor s peřím (texty beze změny), 'voda' = tvor, který dýchá pod vodou (SPECIES[…].water), 'bez' = všichni ostatní
//   bez peří. Nový druh: ptáka, plaza, rybu i bezobratlého pozná sám podle příznaku druhu, super tvor s peřím potřebuje řádek v PEROVI.
// Čistá logika bez DOMu, načte se před nest.js, výstupy jsou ve veřejném API Nest.* (illOf, needOf, partWord, winterJoke).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestSkupiny = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Super tvorové s peřím (ostatní ptáky a sovy pozná isFeathered podle příznaků druhu)
    const PEROVI = ['fenix', 'tucnak', 'raptor', 'albatros', 'slepice', 'pstros', 'hyl', 'noh', 'hipogryf', 'kokatrice', 'garuda', 'aruna', 'cikavac', 'yatagarasu', 'archaeopteryx', 'ohnivak', 'bennu', 'dodo', 'kejhal'];
    // Nemoci (nest.js ILLS), které mají pro skupinu jiné texty: name, acc = 4. pád do „Na …“, sign = podle čeho se pozná
    const BEZ_ILLS = {
        bricho: { sign: 'Choulí se a nechce jíst.' },
        peri: { name: 'Svědění', acc: 'svědění', sign: 'Pořád se o něco otírá.' },
        stesk: { sign: 'Zůstává v koutě a smutně kouká.' },
        paraziti: { sign: 'Pořád se vrtí, všude je plno nepořádku a něco v něm leze.' }
    };
    const SKUPINY_ILLS = {
        pero: {},
        bez: BEZ_ILLS,
        voda: {
            ...BEZ_ILLS,
            ryma: { sign: 'Pouští bublinky a potřebuje teplo.' },
            // Kdo žije ve vodě, žízeň nemá: nevyměněná voda se zakalí. Lék je stejný (Čerstvá voda s minerály)
            zizen: { name: 'Kalná voda', acc: 'kalnou vodu', sign: 'Voda je dlouho nevyměněná a špatně se v ní dýchá.' }
        }
    };
    // Potřeby (nest.js NEEDS a EXTRA_NEEDS) s jinými slovy. Robot má místo vody olejíček. Zima pod vodou: místo tepla sníh na ledu,
    // zdarma a bez předmětu (free), se stejným peříčkem. Sníh stíní, rostliny pod ledem bez světla netvoří kyslík, proto se
    // z rybníků odklízí. Navíc: card = název karty, art = obrázek karty i záložky, note = proč, text = hláška po splnění, fx = animace
    const SKUPINY_NEEDS = {
        voda: {
            cistota: { action: 'Vyčistit', done: 'Vyčištěno' },
            voda: { label: 'Voda', action: 'Nová voda', done: 'Voda je čerstvá' },
            zima: {
                label: 'Sníh na ledu', action: 'Odhrnout', done: 'Odhrnuto', free: true, fx: 'snow', card: 'Odhrnout sníh z ledu', art: 'predmet-lopatka',
                note: 'Pod sněhem je ve vodě tma a ubývá kyslík.', text: 'Led je bez sněhu. Slunce svítí až pod vodu, rostliny tam tvoří kyslík a dobře se tam dýchá.'
            }
        }
    };
    const ROBOT_VODA = { label: 'Olej', action: 'Namazat', done: 'Namazáno', icon: 'droplets' };
    // Zima (potřeba navíc): komu zima nevadí a proč (v záložce je místo péče jen vysvětlení)
    const ZIMA = {
        tucnak: 'Tučňák zimu miluje! Doma v Antarktidě bývá i minus 40 stupňů. Tučňáci se zahřívají v hloučku a střídají se, kdo stojí uprostřed.'
    };
    // Odchod od hráče: kdo má křídla, odletí, ostatní odejdou. Tvary: ted (odletí), ona, on, ony, oni (víc tvorů naráz)
    const ODCHOD = { leti: { ted: 'odletí', ona: 'odletěla', on: 'odletěl', ony: 'odletěly', oni: 'odletěli' }, jde: { ted: 'odejde', ona: 'odešla', on: 'odešel', ony: 'odešly', oni: 'odešli' } };

    // Názvy fází 1 až 4 podle toho, co je na obrázku a jak druh opravdu dospívá (docs/sovicka/197-nazvy-fazi.md). Fáze 0 je vždy Vejce
    // a fáze 5 Dospělý či Dospělá podle pohlaví. Druh, který tu není, má obecné názvy (nest.js PHASES, BIRD_PHASES, CREATURE_PHASES).
    // Vejce ukazuje jen obecné názvy, aby neprozradilo, kdo se vylíhne (nest.js phaseNamesOf)
    const BROUK = ['Malá larva', 'Velká larva', 'Kukla', 'Mladý brouk'];
    const ZABA = ['Pulec', 'Pulec s nohama', 'Žabka s ocáskem', 'Mladá žába'];
    const KURATKO = ['Kuřátko', 'Větší kuřátko', 'Odrostlé kuře', 'Dospívající'];
    const KACATKO = ['Káčátko', 'Větší káčátko', 'Mladá kachna', 'Dospívající'];
    const HOUSATKO = ['Housátko', 'Větší housátko', 'Mladá husa', 'Dospívající'];
    const DRACE = ['Dráčátko', 'Dráče', 'Odrostlé dráče', 'Dospívající'];
    const FAZE = {
        beruska: BROUK, svetluska: BROUK, rohac: BROUK, tesarik: BROUK, golias: BROUK, cheprer: BROUK,
        motyl: ['Malá housenka', 'Velká housenka', 'Kukla', 'Mladý motýl'],
        // Šídlo a ruměnice kuklu nemají: z nymfy se svléká rovnou dospělý hmyz
        vazka: ['Malá nymfa', 'Velká nymfa', 'Vylíhlé šídlo', 'Mladé šídlo'],
        rumenice: ['Malá nymfa', 'Větší nymfa', 'Velká nymfa', 'Mladá ruměnice'],
        tarantule: ['Pavoučátko', 'Malý sklípkan', 'Větší sklípkan', 'Dospívající'],
        snek: ['Hlemýždík', 'Malý hlemýžď', 'Větší hlemýžď', 'Dospívající'],
        krevetka: ['Krevetička', 'Malá krevetka', 'Větší krevetka', 'Dospívající'],
        chobotnice: ['Chobotnička', 'Malá chobotnice', 'Větší chobotnice', 'Dospívající'],
        konik: ['Koníček', 'Malý koník', 'Větší koník', 'Dospívající'],
        koi: ['Plůdek', 'Rybka', 'Mladý kapr', 'Dospívající'],
        mlok: ['Malá larva', 'Velká larva', 'Mladý mlok', 'Dospívající'],
        axolotl: ['Malá larva', 'Velká larva', 'Mladý axolotl', 'Dospívající'],
        strasna: ZABA, dvoubarva: ZABA, barvirska: ZABA, trojbarva: ZABA, rohatka: ZABA, rosnicka: ZABA,
        slepice: ['Kuřátko', 'Větší kuřátko', 'Kuřička', 'Mladá slepice'],
        kokatrice: KURATKO, pav: KURATKO, kivi: KURATKO, emu: KURATKO, pstros: KURATKO, kulik: KURATKO, tinama: KURATKO,
        kachna: KACATKO, mandarinka: KACATKO, husa: HOUSATKO, kejhal: HOUSATKO,
        dracek: DRACE, wyverna: DRACE,
        // Čínský drak začíná jako kapr z pověsti o Dračí bráně
        cinskydrak: ['Kapřík', 'Dráče', 'Odrostlé dráče', 'Dospívající'],
        jednorozec: ['Hříbátko', 'Hříbě', 'Odrostlé hříbě', 'Dospívající'],
        robot: ['Robůtek', 'Malý robot', 'Větší robot', 'Skoro hotový robot'],
        origami: ['První přehyby', 'Papírové ptáče', 'Papírový ptáček', 'Skoro hotový ptáček']
    };

    const create = ({ ILLS, SPECIES }) => {
        const info = (sp) => SPECIES[sp] || {};
        const isWaterSp = (sp) => Boolean(info(sp).water);
        // Sova = druh bez příznaku skupiny, který není super vzácný; neznámý druh (vejce) platí za sovu jako jinde v Hnízdě
        const isFeathered = (sp) => { const s = info(sp); return Boolean(s.bird) || PEROVI.includes(sp) || (s.tier !== 'super' && !s.reptile && !s.bug && !s.fish); };
        const groupOf = (sp) => (isWaterSp(sp) ? 'voda' : isFeathered(sp) ? 'pero' : 'bez');
        const illOf = (ill, sp = '') => ({ ...ILLS[ill], ...(SKUPINY_ILLS[groupOf(sp)][ill] || {}) });
        const needOf = (need, sp = '') => (sp === 'robot' && need === 'voda' ? ROBOT_VODA : (SKUPINY_NEEDS[groupOf(sp)] || {})[need] || {});
        // Vysvětlení, proč tvorovi zima nevadí ('' = v zimě něco potřebuje: teplo, nebo pod vodou odhrnout sníh)
        const winterWhy = (sp) => ZIMA[sp] || '';
        // forma: 'ted' (odletí), 'ona' (odletěla), 'on' (odletěl)
        const partWord = (sp, forma) => ODCHOD[info(sp).wings === false ? 'jde' : 'leti'][forma];
        return { groupOf, illOf, isFeathered, isWaterSp, needOf, partWord, winterWhy };
    };
    return { create, FAZE, PEROVI, SKUPINY_ILLS, SKUPINY_NEEDS };
});
