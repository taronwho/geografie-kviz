// Hádej, co jsem: co už plyne z odpovědí (část hadej-co.js). Nabídka otázek neukáže otázku, jejíž odpověď hráč už zná z toho,
// co zjistil: okruh z otázek Jsi člověk?, Jsi zvíře? a podobných nebo z Co jsi zač? (pak zmizí otázky na ostatní okruhy a otázky,
// které se k okruhu nehodí), hodnota z jiné otázky (kontinent → Z Evropy?, století → Před rokem 1900?, stát → kontinent).
// Usuzuje jen z odpovědí, které hráč dostal, a z významu otázek, ne z tajné věci: okruh se bere jako nejistý, dokud ho hráč nezná
// (Ne na Jsi člověk? nechá ostatní okruhy), a tabulky stát → kontinent, město → stát a oblast → stát se skládají ze všech věcí
// ve hře (jen jednoznačné dvojice). Skóre ani zápis to nemění: položenou otázku jde přehrát dál (hadej-co.js canAsk), jen se
// nenabízí. Od 23. 12. 2026 (usesV3 z hadej-co.js) i z otázek na druh (hadej-co-druhy.js): odpovědi zúží druhy, které připadají
// v úvahu (candidates), otázka na druh, jejíž odpověď je u všech zbylých druhů stejná, se nenabízí, a když zbude jeden druh a hráč
// zná okruh, druh je známý (kindKnown). Test: tests/hadej-co-nabidka.test.js (každý závěr sedí s odpověďmi všech věcí),
// tests/hadej-co-druhy.test.js. Popis: docs/sovicka/66-hadej.md a 74-hadej-stupne.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory();
    if (isNode) module.exports = api;
    else root.MudrlantHadejCoNabidka = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';

    // Otázky na okruh a jejich odpovědi u okruhů, které hráč rozezná (jine = nic z toho, hráč neví, co to je)
    const CATEGORIES = ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'jidlo'];
    const none = { clovek: 0, zvire: 0, mapa: 0, stavba: 0, dilo: 0, jidlo: 0 };
    const CLASS_CATEGORY = {
        clovek: { ...none, clovek: 1 }, zvire: { ...none, zvire: 1 }, misto: { ...none, mapa: 1 }, stavba: { ...none, mapa: 1, stavba: 1 },
        dilo: { ...none, dilo: 1 }, jidlo: { ...none, jidlo: 1 }, jine: none
    };
    const CLASS_OF_GROUP = { osobnost: 'clovek', zvire: 'zvire', zeme: 'misto', stavba: 'stavba', dilo: 'dilo', jidlo: 'jidlo' };
    const PLACES = new Set(['hora', 'jezero', 'ostrov']);
    // Obecné otázky, které se k okruhu nebo druhu nehodí: odpověď je u všech jeho věcí stejná (platí, až když hráč okruh zná)
    const CLASS_FIXED = { zvire: { stari: 1, evropa: '-', cesko: '-' }, misto: { dnes: 1 }, dilo: { dnes: 1 }, jidlo: { dnes: 1, stari: '-' } };
    const KIND_FIXED = {
        pravek: { dnes: 0 }, stat: { stari: '-' }, hora: { stari: 1 }, jezero: { stari: 1 }, ostrov: { stari: 1 },
        film: { stari: 0 }, animak: { stari: 0 }, serial: { stari: 0 }, prvek: { dnes: 1, stari: 1, evropa: '-', cesko: '-' },
        // Jsi nápoj? (od 22. 12. 2026) plyne z druhu jídla
        pokrm: { piti: 0 }, sladkost: { piti: 0 }, syr: { piti: 0 }, napoj: { piti: 1 }, alkohol: { piti: 1 }
    };
    // Otázky o úmrtí: u žijících osobností odpověď „Pořád žiju.“
    const DEATH = ['stoletiUmrti', 'umrtiJinde', 'statUmrti', 'vekUmrti'];
    // Čím je jméno známé (osobnosti z dějin) a otázky ano a ne na totéž
    const BINARY_FIELD = { politika: 'politikou', valka: 'válečnictvím', vira: 'vírou a církví', objevy: 'objevitelskými cestami' };
    // Počet obyvatel (kategorie) → Máš víc než milion obyvatel?
    const POP_MILLION = { p1: 0, p2: 0, p3: 0, p4: 0, p5: 0, p6: 1, p7: 1 };
    // Dvojice otázek uvnitř druhu, kde jedna odpověď určuje druhou (tabulka ze všech věcí druhu, jen jednoznačné hodnoty)
    const KIND_PAIRS = [['titul', 'zena'], ['urad', 'zena'], ['skupinaPrvku', 'kov'], ['skupinaPrvku', 'skupenstvi'],
        ['sport', 'zimni'], ['rad', 'selma'], ['rad', 'pevec'], ['autor', 'zenaAutor'], ['autor', 'autorZije'], ['rezie', 'rezieZije'],
        ['skupinaPrvku', 'radioaktivni'], ['skupinaPrvku', 'hustota']];
    // Mezinárodní červený seznam: ohrožené kategorie (Jsi ohrožený druh? Ano), málo dotčený druh (Ne)
    const THREATENED = new Set(['VU', 'EN', 'CR']);
    // Sousedé Česka (všichni v Evropské unii)
    // Poloha, kterou hráč zná, jakmile ví město (hlášení hráče 24. 12. 2026: po Londýnu nabízela hra za 6 bodů Část státu). Stát tu není,
    // ten hlídá tabulka: Řím je ve hře v Itálii i ve Vatikánu
    const AFTER_CITY = new Set(['kontinent', 'evropa', 'cesko', 'eu', 'soused', 'region', 'severPraha', 'vychodPraha', 'jih', 'tropy', 'praha']);
    const CONTINENT_RE = /^[A-Z]{2}(\+[A-Z]{2})*$/;
    const europeOf = (code) => (code === 'EU' ? 1 : String(code).split('+').includes('EU') ? 'cast' : 0);

    // Pocházíš z Česka? podle seznamu zemí (díla, jídla): 1 = jen Česko (Čechy, Morava), 'cs' = Československo, 'cast' = Česko
    // i jinde, 0 = jinde, undefined = sporné (státy, ke kterým patřily i české země)
    const CZECH_LANDS = new Set(['Česko', 'Čechy', 'Morava', 'Protektorát Čechy a Morava']);
    const CZECHOSLOVAKIA = new Set(['Československo', 'Třetí Československá republika']);
    const WITH_CZECH_LANDS = new Set(['Rakousko-Uhersko', 'Rakouské císařství', 'Habsburská monarchie', 'Svatá říše římská', 'Rakouské arcivévodství']);
    const ceskoOfLands = (lands) => {
        const list = (Array.isArray(lands) ? lands : String(lands || '').split(', ')).map(name => String(name).trim()).filter(Boolean);
        if (!list.length || list.some(name => WITH_CZECH_LANDS.has(name))) return undefined;
        const czech = list.filter(name => CZECH_LANDS.has(name)).length;
        const cs = list.filter(name => CZECHOSLOVAKIA.has(name)).length;
        if (cs) return cs === list.length ? 'cs' : undefined;
        return czech === list.length ? 1 : czech ? 'cast' : 0;
    };

    const create = ({ KINDS, Druhy = null, Jidlo = null, usesV3 = () => false, usesV4 = () => false, usesV5 = () => false }) => {
        const KIND_IDS = Object.keys(KINDS);
        const DRUHY_IDS = Druhy ? Druhy.IDS : [];
        const classOf = (kind) => CLASS_OF_GROUP[KINDS[kind].group] || (PLACES.has(kind) ? 'misto' : 'jine');
        const fixedOf = (kind) => ({ ...(CLASS_FIXED[classOf(kind)] || {}), ...(KIND_FIXED[kind] || {}) });
        const FIXED_IDS = [...new Set(KIND_IDS.flatMap(kind => Object.keys(fixedOf(kind))))];

        // Tabulky ze všech věcí ve hře: hodnota → druhá hodnota, jen když je u všech věcí stejná (jinak null)
        const tables = (items) => {
            const add = (map, key, value) => {
                if (key === undefined || value === undefined || value === null || value === '-') return;
                if (!map.has(key)) map.set(key, value);
                else if (map.get(key) !== value) map.set(key, null);
            };
            const stateContinent = new Map();
            const cityState = new Map();
            const regionState = new Map();
            const kindPairs = new Map();
            for (const item of items) {
                const a = item.a || {};
                add(stateContinent, a.rodiste, a.odkud);
                add(stateContinent, a.stat, a.kontinent);
                add(stateContinent, a.zeme, a.odkud);
                if (item.kind === 'stat') add(stateContinent, item.n, a.kontinent);
                if (item.kind === 'mesto') add(cityState, item.n, a.stat);
                add(cityState, a.mesto, a.stat);
                add(regionState, a.region, a.stat);
                const pairs = kindPairs.get(item.kind) || new Map();
                for (const [from, to] of KIND_PAIRS) {
                    if (!(from in a) || !(to in a)) continue;
                    const key = `${from}>${to}`;
                    const map = pairs.get(key) || new Map();
                    add(map, a[from], a[to]);
                    pairs.set(key, map);
                }
                kindPairs.set(item.kind, pairs);
            }
            return { stateContinent, cityState, regionState, kindPairs };
        };

        // Pravidla: val(id) = známá odpověď (položená nebo odvozená), put(id, hodnota) = odpověď plyne z ostatních
        const RULES = [
            // Kontinent, Evropa, Česko, Evropská unie
            (val, put) => {
                for (const id of ['odkud', 'kontinent']) {
                    const code = val(id);
                    if (typeof code !== 'string' || !CONTINENT_RE.test(code)) continue;
                    put('evropa', europeOf(code));
                    if (code !== 'EU') { put('eu', 0); put('soused', 0); }
                    if (!code.split('+').includes('EU')) put('cesko', 0);
                }
                const europe = val('evropa');
                if (europe === 1) { put('odkud', 'EU'); put('kontinent', 'EU'); }
                if (europe === 0) { put('cesko', 0); put('eu', 0); put('soused', 0); }
                if (europe === '-') put('cesko', '-');
                const czech = val('cesko');
                if (czech === 1 || czech === 'cs') put('evropa', 1);
                if (czech === '-') put('evropa', '-');
                if (czech === 1) { put('rodiste', 'Česko'); put('stat', 'Česko'); }
                if (val('eu') === 1 || val('soused') === 1) { put('evropa', 1); put('kontinent', 'EU'); }
                if (val('soused') === 1) put('eu', 1);
                if (val('eu') === 0) put('soused', 0);
            },
            // Stát → kontinent a Česko, město a část státu → stát (tabulky ze všech věcí)
            (val, put, ctx) => {
                const t = ctx.tables;
                const born = val('rodiste');
                if (typeof born === 'string') { put('cesko', born === 'Česko' ? 1 : 0); if (t) put('odkud', t.stateContinent.get(born)); }
                const state = val('stat');
                if (typeof state === 'string') { put('cesko', state === 'Česko' ? 1 : 0); if (t) put('kontinent', t.stateContinent.get(state)); }
                const land = val('zeme');
                if (typeof land === 'string') { put('cesko', ceskoOfLands([land])); if (t) put('odkud', t.stateContinent.get(land)); }
                if (!t) return;
                const city = val('mesto');
                if (typeof city === 'string') put('stat', t.cityState.get(city));
                const region = val('region');
                if (typeof region === 'string') put('stat', t.regionState.get(region));
            },
            // Osobnosti: narození, století, život a úmrtí, věk, čím je jméno známé
            (val, put, ctx) => {
                if (ctx.cls !== 'clovek') return;
                const decade = val('desetiletiNar');
                if (Number.isFinite(decade)) { put('stoleti', Math.floor(decade / 100) + 1); put('stari', decade < 1900 ? 'n1' : 'n0'); }
                const century = val('stoleti');
                if (Number.isFinite(century)) put('stari', century <= 19 ? 'n1' : 'n0');
                if (val('stari') === 'n1') put('dnes', 0);
                if (val('dnes') === 1) { put('stari', 'n0'); DEATH.forEach(id => put(id, 'zije')); }
                for (const id of DEATH) {
                    const value = val(id);
                    if (value === 'zije') put('dnes', 1);
                    else if (value !== undefined) put('dnes', 0);
                }
                const died = val('statUmrti');
                const born = val('rodiste');
                if (typeof died === 'string' && died !== 'zije' && typeof born === 'string') put('umrtiJinde', died === born ? 0 : 1);
                if (val('umrtiJinde') === 0 && typeof born === 'string') put('statUmrti', born);
                if (val('umrtiJinde') === 0 && typeof died === 'string' && died !== 'zije') put('rodiste', died);
                if (val('vek80') === 1) put('vek50', 1);
                if (val('vek50') === 0) put('vek80', 0);
                // Věk při úmrtí po desetiletích → Překročil tvůj věk 50 a 80 let?
                const age = val('vekUmrti');
                if (Number.isInteger(age)) {
                    if (age >= 60) put('vek50', 1);
                    if (age <= 40) put('vek50', 0);
                    if (age >= 90) put('vek80', 1);
                    if (age <= 70) put('vek80', 0);
                }
                const field = val('obor');
                if (field !== undefined) for (const [id, value] of Object.entries(BINARY_FIELD)) put(id, value === field ? 1 : 0);
                for (const [id, value] of Object.entries(BINARY_FIELD)) {
                    if (val(id) !== 1) continue;
                    put('obor', value);
                    for (const other of Object.keys(BINARY_FIELD)) if (other !== id) put(other, 0);
                }
            },
            // Díla a stavby: rok, desetiletí a století vzniku → Před rokem 1900?
            (val, put, ctx) => {
                if (ctx.cls === 'clovek' || !ctx.cls) return;
                const year = val('desetileti');
                if (Number.isFinite(year)) {
                    const decade = Math.floor(year / 10) * 10;
                    put('stari', decade < 1900 ? 1 : 0);
                    put('stoletiDila', Math.floor(decade / 100) + 1);
                }
                const century = val('stoletiDila');
                if (Number.isFinite(century)) put('stari', century <= 19 ? 1 : 0);
                // Postavili tě před rokem 1500? (stavby od 22. 12. 2026): desetiletí vzniku se uvádí až od roku 1800
                if (Number.isFinite(century)) put('pred1500', century <= 15 ? 1 : 0);
                if (Number.isFinite(year) || val('stari') === 0) put('pred1500', 0);
                if (val('pred1500') === 1) put('stari', 1);
            },
            // Od 22. 12. 2026: polokoule a tropy, Praha, ohrožení druhu, perioda a další vlastnosti prvků
            (val, put, ctx) => {
                // Evropa a Severní Amerika leží celé na severní polokouli, Evropa i mimo tropy (stejně tak vše severněji než Praha)
                const code = val('kontinent');
                if (typeof code === 'string' && CONTINENT_RE.test(code)) {
                    const parts = code.split('+');
                    if (parts.every(part => part === 'EU' || part === 'NA')) put('jih', 0);
                    if (parts.every(part => part === 'EU')) put('tropy', 0);
                    if (code === 'AN') { put('jih', 1); put('tropy', 0); }
                }
                if (val('severPraha') === 1 || val('evropa') === 1 || val('cesko') === 1) { put('jih', 0); put('tropy', 0); }
                if (val('jih') === 1 || val('tropy') === 1) { put('severPraha', 0); put('evropa', 0); }
                // Stojíš v Praze? podle města a státu
                const city = val('mesto');
                if (typeof city === 'string') put('praha', city === 'Praha' ? 1 : 0);
                const state = val('stat');
                if (typeof state === 'string' && state !== 'Česko') put('praha', 0);
                if (val('cesko') === 0 || val('evropa') === 0) put('praha', 0);
                if (val('praha') === 1) { put('mesto', 'Praha'); put('stat', 'Česko'); put('cesko', 1); }
                // Ohrožení druhu: kategorie červeného seznamu → Jsi ohrožený druh?, vyhynulý druh → Žiješ ještě dnes?
                const status = val('ohrozeni');
                if (typeof status === 'string') {
                    if (THREATENED.has(status)) put('ohrozeny', 1);
                    if (status === 'LC') put('ohrozeny', 0);
                    if (status === 'EX') put('dnes', 0);
                }
                if (val('ohrozeny') === 0) put('ohrozeni', 'LC');
                if (ctx.cls === 'zvire' && val('dnes') === 0) put('ohrozeni', 'EX');
                // Perioda (řádek tabulky) → protonové číslo a radioaktivita, plyny jsou lehčí než voda
                const period = val('perioda');
                if (Number.isInteger(period)) {
                    if (period <= 3) put('z20', 0);
                    if (period >= 5) put('z20', 1);
                    if (period <= 4) { put('z50', 0); put('radioaktivni', 0); }
                    if (period >= 6) put('z50', 1);
                    if (period === 7) put('radioaktivni', 1);
                }
                if (val('z20') === 0) put('radioaktivni', 0);
                if (val('radioaktivni') === 1) put('z20', 1);
                if (val('skupenstvi') === 'plyn') put('hustota', 0);
            },
            // Jméno o jednom slově, výšky, obyvatelé, protonové číslo, plyny nejsou kovy
            (val, put) => {
                if (val('vyska300') === 1) put('vyska100', 1);
                if (val('vyska100') === 0) put('vyska300', 0);
                if (val('vyska4') === 1) put('vyska2', 1);
                if (val('vyska2') === 0) put('vyska4', 0);
                if (val('z50') === 1) put('z20', 1);
                if (val('z20') === 0) put('z50', 0);
                if (val('skupenstvi') === 'plyn') put('kov', 0);
                if (val('slova') === 1) put('pismeno2', '-');
                if (val('pismeno2') === '-') put('slova', 1);
                const people = val('obyvatele');
                if (people in POP_MILLION) put('milion', POP_MILLION[people]);
            },
            // Jídlo a pití (od 28. 12. 2026, hadej-co-jidlo.js): polévka → druh jídla, z hovězího masa → maso
            (val, put) => { if (Jidlo) Jidlo.rule(val, put); },
            // Dvojice uvnitř druhu (titul → žena, skupina prvků → kov), jen když hráč zná druh
            (val, put, ctx) => {
                if (!ctx.tables || ctx.kinds.length !== 1) return;
                const pairs = ctx.tables.kindPairs.get(ctx.kinds[0]);
                if (!pairs) return;
                for (const [from, to] of KIND_PAIRS) {
                    const map = pairs.get(`${from}>${to}`);
                    const value = val(from);
                    if (map && value !== undefined) put(to, map.get(value));
                }
            }
        ];

        // Odpovědi na položené otázky (bez Co jsi zač?): Map id → hodnota
        const knownOf = (round) => {
            const answers = round.item.a || {};
            const known = new Map();
            for (const entry of round.log || []) if (entry[0] === 'q' && entry[1] !== 'zaco' && entry[1] in answers) known.set(entry[1], answers[entry[1]]);
            return known;
        };
        // Druhy, které podle odpovědí na otázky na okruh ještě připadají v úvahu (po Co jsi zač? jen druh věci). Jen z odpovědí,
        // které hráč dostal, takže to nic neprozradí. Od 22. 12. 2026 z toho hadej-co.js odemyká otázky společné celému okruhu,
        // od 23. 12. 2026 druhy zúží i odpovědi na otázky na druh (druh mimo scope otázky, na kterou hráč dostal odpověď, vypadne).
        const candidates = (round, known = knownOf(round)) => {
            if (round.revealed) return [round.item.kind];
            const v3 = Druhy && usesV3(round);
            // Od 26. 12. 2026 i podle odpovědi, která patří jedinému druhu (klášter je náboženská stavba, polévka jídlo, šelmy savci)
            const v5 = Druhy && usesV5(round);
            return KIND_IDS.filter(kind => CATEGORIES.every(cat => !known.has(cat) || CLASS_CATEGORY[classOf(kind)][cat] === known.get(cat))
                && (!v3 || DRUHY_IDS.every(id => !known.has(id) || Druhy.kindValue(kind, id) === Druhy.valueOf(known.get(id))))
                && (!v5 || Druhy.VALUE_IDS.every(id => !known.has(id) || (Druhy.kindOfValue(id, known.get(id)) || kind) === kind)));
        };
        // Okruh zná hráč z Co jsi zač? nebo z Ano na otázku na okruh (od 23. 12. 2026 i na otázku na druh, třeba Jsi chemický
        // prvek?), „nic z toho“ (jine) za okruh nepovažuje,
        // a od 23. 12. 2026 i z vyloučení: zbylé druhy patří do jednoho okruhu, ne do „nic z toho“ (jídlo po Ne na ostatní okruhy
        // a na Jsi chemický prvek?)
        const explicitOf = (round, known) => round.revealed || CATEGORIES.some(cat => known.get(cat) === 1)
            || (Boolean(Druhy) && usesV3(round) && (DRUHY_IDS.some(id => Druhy.valueOf(known.get(id)) === 1)
                || new Set(candidates(round, known).map(classOf)).size === 1 && classOf(candidates(round, known)[0]) !== 'jine'));
        const explicit = (round) => explicitOf(round, knownOf(round));
        // Druh je známý (od 23. 12. 2026): hráč zná okruh a z odpovědí zbyl jediný druh
        const kindKnown = (round) => {
            const known = knownOf(round);
            return explicitOf(round, known) && candidates(round, known).length === 1;
        };
        // Odpovědi, které plynou z toho, co hráč zjistil: Map id → hodnota (bez položených otázek)
        const settled = (round, tables) => {
            const known = knownOf(round);
            const kinds = candidates(round, known);
            const classes = new Set(kinds.map(classOf));
            const explicit = explicitOf(round, known);
            const implied = new Map();
            let changed = false;
            const val = (id) => (known.has(id) ? known.get(id) : implied.get(id));
            const put = (id, value) => {
                if (value === undefined || value === null || known.has(id) || implied.has(id)) return;
                implied.set(id, value);
                changed = true;
            };
            const same = (list) => (list.length && list.every(value => value !== undefined && value === list[0]) ? list[0] : undefined);
            for (const cat of CATEGORIES) put(cat, same(kinds.map(kind => CLASS_CATEGORY[classOf(kind)][cat])));
            if (explicit) for (const id of FIXED_IDS) put(id, same(kinds.map(kind => fixedOf(kind)[id])));
            // Otázky na druh (od 23. 12. 2026): odpověď, která je u všech zbylých druhů stejná. Ano jen při známém okruhu (Ne na všechny
            // okruhy nechá jen chemické prvky, Jsi chemický prvek? ale zůstane v nabídce)
            if (Druhy && usesV3(round)) {
                for (const id of DRUHY_IDS) {
                    const value = same(kinds.map(kind => Druhy.kindValue(kind, id)));
                    if (value === 0 || (value === 1 && explicit)) put(id, value);
                }
            }
            const ctx = { cls: classes.size === 1 ? [...classes][0] : null, kinds, tables };
            do {
                changed = false;
                for (const rule of RULES) rule(val, put, ctx);
            } while (changed);
            return implied;
        };

        // Zbytečná otázka: odpověď hráč zná z toho, co ví o světě, i když ji pravidla nahoře neumí přesně odvodit (od 25. 12. 2026,
        // usesV4). Známé město = všechny otázky na polohu.
        // Po Pocházíš z Česka? Ano (nebo Jsem z Československa.) nabídka nechce Zemi původu, i když ji data u některých jídel vedou jako Čechy
        // nebo Moravu (hlášení hráče 27. 12. 2026: stála 3 body a řekla totéž).
        const needless = (round, id) => usesV4(round) && ((AFTER_CITY.has(id) && knownOf(round).has('mesto'))
            || (id === 'zeme' && [1, 'cs'].includes(knownOf(round).get('cesko'))));

        // Co plyne z tipu (od 26. 12. 2026, usesV5): Blízko, ale jiný druh (jiné zvíře stejného rodového jména a čeledi) prozradí druh,
        // řád i čeleď, Ano, ale buď přesnější (rodové jméno zvířete) navíc první písmeno
        const AFTER_KIN = new Set(['rad', 'celed', 'zaco', ...DRUHY_IDS]);
        const firstWord = (text) => String(text || '').trim().split(/\s+/)[0].toLowerCase();
        const knownByTip = (round, id, data) => {
            const item = round.item;
            if (!usesV5(round) || !data || KINDS[item.kind].group !== 'zvire' || !(AFTER_KIN.has(id) || id === 'pismeno')) return false;
            const genus = firstWord(item.n);
            return (round.log || []).some(([type, value]) => {
                if (type === 't') return firstWord(value) === genus && String(value).trim().split(/\s+/).length === 1;
                const other = type === 'g' && value !== item.q ? data.byQ.get(value) : null;
                return Boolean(other) && other.kind === item.kind && firstWord(other.n) === genus && (other.a || {}).celed === (item.a || {}).celed;
            });
        };

        return { CATEGORIES, knownByTip, tables, settled, needless, knownOf, candidates, classOf, explicit, kindKnown };
    };

    return { CATEGORIES, CLASS_CATEGORY, CLASS_FIXED, KIND_FIXED, BINARY_FIELD, POP_MILLION, KIND_PAIRS, THREATENED, europeOf, ceskoOfLands, create };
});
