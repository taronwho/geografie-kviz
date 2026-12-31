// Hnízdo: rychlá stavba domova pro ptáky, kteří nehnízdí na stromě (docs/sovicka/164-stavba-domova.md), a hnízda ve větvích pro ptáky,
// kteří si staví hnízdo v koruně stromu (docs/sovicka/171-hnizdo-ve-vetvich.md), část logiky nest.js.
// Když se vylíhne pták ze země, od vody nebo z útesu a hráč pro něj ještě žádný domov nemá, může ho postavit: tři kroky po čtyřech
// kusech materiálu. Materiál dávají hry a péče (vždy právě ten kus, který chybí, nejvýš HOME_DAY_CAP denně z her), takže stavba
// trvá 2 až 4 dny. Mládě se zatím má dobře na stromě, nic nespěchá a nic se neztrácí. Hotový domov zůstane navždy a platí stejně
// jako domov získaný za speciálního tvora (nest-domovy.js ownedDomovy).
// Postavené kroky jsou v state.bd jako u hnízd na stromě (klíč „domov|krok“, krok 1–3 → den), materiál za ně odečte balance.
// Tabulka je statická (nest-stavba.js a nest-domovy.js ji potřebují hned), create(ctx) dává logiku. Čistá logika bez DOMu a bez sítě.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestDomovStavba = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Materiál jen na domovy (předměty jsou v nest.js ITEMS, bound: patří jen hráči, nekoupí se, neprodá ani nevymění)
    const HOME_MATS = ['hlina', 'oblazky', 'sucha-trava', 'spadane-listi', 'orobinec', 'kapradi', 'proutky'];
    // Hnízdo ve větvích (oddíl 171): jediný domov, který si žádá už vejce. Pozná se podle vzhledu, který hráč vidí (c.re.s, u kukaččího
    // vejce taky jen vzhled), takže hra nic neprozradí. Do dostavění leží vejce v dubu nebo tam, kam přišlo.
    const CROWN = 'koruna';
    // Kdo si domov žádá (druh → proč nepatří na strom, fakta ověřená ve zdrojích, viz docs 164) a tři kroky stavby.
    // Texty kroků nesmí jmenovat jiné druhy: hráč neví, kdo další ve hře je. V domově může bydlet i ten, kdo tu není (hosts
    // v nest-domovy.js: papoušci, kolibřík, cetie), ti ale na stromě bydlí taky dobře, a proto si stavbu nežádají ani se sami nestěhují.
    const STAVBY = {
        jezirko: {
            for: {
                kachna: 'Kachna divoká hnízdí na zemi blízko vody.', labut: 'Labuť velká si staví velké hnízdo z vodních rostlin na břehu.',
                lednacek: 'Ledňáček říční hnízdí v noře, kterou si vyhrabe ve svislém břehu.', vlhovec: 'Vlhovec červenokřídlý si plete hnízdo mezi stébly orobince nad vodou.'
            },
            kroky: [
                { name: 'Ostrůvek z oblázků', text: 'Oblázky u břehu drží pevně, voda je neodnese.', need: { oblazky: 4 } },
                { name: 'Orobinec u vody', text: 'Hustý orobinec schová hnízdo z obou stran.', need: { orobinec: 4 } },
                { name: 'Suché lůžko', text: 'Navrch orobinec a suchá tráva, aby se hnízdo nenamočilo.', need: { orobinec: 2, 'sucha-trava': 2 } }
            ]
        },
        prales: {
            for: { tinama: 'Tinama větší hnízdí na zemi v pralese, často mezi kořeny velkých stromů.' },
            kroky: [
                { name: 'Listí mezi kořeny', text: 'Silná vrstva listí mezi kořeny velkého stromu.', need: { 'spadane-listi': 4 } },
                { name: 'Zástěna z kapradí', text: 'Kapradí zakryje hnízdo shora i z boku.', need: { kapradi: 4 } },
                { name: 'Měkký důlek', text: 'Důlek v listí se suchou trávou na dně.', need: { 'spadane-listi': 2, 'sucha-trava': 2 } }
            ]
        },
        dvorek: {
            for: { husa: 'Husa landeská je domácí husa. Nehnízdí na stromě, ale na zemi v podestýlce.' },
            kroky: [
                { name: 'Rovná podlaha', text: 'Udusaná hlína, aby v kurníku nebylo mokro.', need: { hlina: 4 } },
                { name: 'Podestýlka', text: 'Suchá tráva po celé podlaze. Je měkká a hřeje.', need: { 'sucha-trava': 4 } },
                { name: 'Kulaté hnízdo', text: 'Kruh z orobince a uvnitř suchá tráva.', need: { orobinec: 2, 'sucha-trava': 2 } }
            ]
        },
        savana: {
            for: { kralici: 'Sýček králičí hnízdí v norách, které vyhrabala jiná zvířata.' },
            kroky: [
                { name: 'Důlek v zemi', text: 'Hluboký důlek s okrajem z udusané hlíny.', need: { hlina: 4 } },
                { name: 'Pevný okraj', text: 'Hlína s oblázky drží okraj, aby se důlek nezasypal.', need: { hlina: 2, oblazky: 2 } },
                { name: 'Měkké dno', text: 'Suchá tráva na dno, aby nebylo tvrdé.', need: { 'sucha-trava': 4 } }
            ]
        },
        laguna: {
            for: { pelikan: 'Pelikán bílý hnízdí na zemi, nejčastěji na ostrovech a v rákosí.', plamenak: 'Plameňák růžový si u vody staví kopeček z bahna.' },
            kroky: [
                { name: 'Kruh z oblázků', text: 'Oblázky drží písek pohromadě, aby ho nesmyla vlna.', need: { oblazky: 4 } },
                { name: 'Kopeček z hlíny', text: 'Mokrá hlína na slunci ztvrdne. Nahoře zůstane sucho.', need: { hlina: 4 } },
                { name: 'Orobinec a tráva', text: 'Měkké dno z orobince a suché trávy.', need: { orobinec: 2, 'sucha-trava': 2 } }
            ]
        },
        utes: {
            for: { papuchalk: 'Papuchalk severní si zobákem hrabe noru v hlíně nad mořem.', alkoun: 'Alkoun úzkozobý hnízdí na skalních římsách nad mořem.', tlustozoby: 'Alkoun tlustozobý sedí na úzkých římsách v nejstrmější části útesu.' },
            kroky: [
                { name: 'Rovná římsa', text: 'Oblázky vyplní díry ve skále, aby se nic neskutálelo dolů.', need: { oblazky: 4 } },
                { name: 'Hlína na útesu', text: 'Silná vrstva hlíny, ve které jde vyhrabat nora.', need: { hlina: 4 } },
                { name: 'Suchá tráva', text: 'Tráva do nory i na římsu, aby skála nestudila.', need: { 'sucha-trava': 4 } }
            ]
        },
        haj: {
            for: { emu: 'Emu hnědý hnízdí na zemi, na podložce ze suché trávy a listí.' },
            kroky: [
                { name: 'Rovné místo', text: 'Hlína srovná zem mezi stromy.', need: { hlina: 4 } },
                { name: 'Podložka z listí', text: 'Silná vrstva listí, aby zem nestudila.', need: { 'spadane-listi': 4 } },
                { name: 'Suchá tráva', text: 'Navrch suchá tráva. Zdálky pak hnízdo není vidět.', need: { 'sucha-trava': 4 } }
            ]
        },
        hrad: {
            for: { pav: 'Páv korunkatý hnízdí na zemi pod keři.' },
            kroky: [
                { name: 'Nízká zídka', text: 'Kulatá zídka z oblázků, aby sem nefoukalo.', need: { oblazky: 4 } },
                { name: 'Kapradí okolo', text: 'Vysoké kapradí schová hnízdo stejně dobře jako keř.', need: { kapradi: 4 } },
                { name: 'Pelíšek z listí', text: 'Suché listí dovnitř za zídku.', need: { 'spadane-listi': 4 } }
            ]
        },
        tundra: {
            for: {
                snezna: 'Sovice sněžná hnízdí na zemi, v mělkém důlku na vyvýšeném místě.', kulik: 'Kulík zlatý hnízdí na zemi v tundře a na vřesovištích.',
                pustovka: 'Kalous pustovka hnízdí na zemi ve vysoké trávě.'
            },
            kroky: [
                { name: 'Suchý kopeček', text: 'Kopeček z hlíny nad mokrou zemí. Je z něj vidět daleko.', need: { hlina: 4 } },
                { name: 'Kameny proti větru', text: 'Stromy v tundře nerostou, vítr zastaví jen kameny.', need: { oblazky: 4 } },
                { name: 'Tráva okolo', text: 'Suchá tráva kolem důlku schová každého, kdo v něm sedí.', need: { 'sucha-trava': 4 } }
            ]
        },
        zeland: {
            for: { kivi: 'Kivi jižní hnízdí v noře nebo v dutém kmeni na zemi.' },
            kroky: [
                { name: 'Nora mezi kořeny', text: 'Hlína zpevní strop nory pod starým stromem.', need: { hlina: 4 } },
                { name: 'Kapradí u vchodu', text: 'Kapradí zakryje vchod, aby do nory přes den nesvítilo slunce.', need: { kapradi: 4 } },
                { name: 'Listí na dno', text: 'Suché listí, aby v noře bylo měkko.', need: { 'spadane-listi': 4 } }
            ]
        },
        // Proutky jsou vlastní materiál: větvičky patří lípě a skále, takže si stavby nic neberou navzájem
        koruna: {
            for: {
                kos: 'Kos černý si staví hnízdo v keři nebo ve větvích stromu.', stehlik: 'Stehlík obecný si staví malé hnízdo na konci větve.',
                sojka: 'Sojka obecná si staví hnízdo ve větvích, často blízko kmene.', straka: 'Straka obecná si staví ve větvích velké hnízdo se stříškou.',
                holub: 'Holub hřivnáč si staví ve větvích řídké hnízdo z proutků.', havran: 'Havran polní hnízdí v korunách vysokých stromů.',
                krkavec: 'Krkavec velký hnízdí vysoko na stromě nebo na skále.', drozd: 'Drozd stěhovavý si staví na větvi hnízdo z trávy a hlíny.',
                kolibrik: 'Kolibřík rubínový má na větvi hnízdo velké jako půlka ořechu.', cetie: 'Cetie jižní si staví hnízdo nízko ve větvích hustého keře.',
                penkava: 'Pěnkava obecná si splétá úhledné hnízdo z mechu a lišejníků v rozsoše větví.',
                mlynarik: 'Mlynařík dlouhoocasý si splétá kulovité hnízdo z mechu, lišejníků a pavučin v keři nebo na stromě.',
                zvonek: 'Zvonek zelený si staví pevné miskovité hnízdo z větviček, mechu a kořínků v hustém keři nebo živém plotě.',
                cizek: 'Čížek lesní si splétá drobné hnízdo z mechu a lišejníků vysoko v koruně smrku nebo borovice.',
                dlask: 'Dlask tlustozobý si staví mělčí hnízdo z tenkých větviček a kořínků vysoko v korunách listnatých stromů.',
                krivka: 'Křivka obecná hnízdí i uprostřed zimy a její miskovité hnízdo je silně vystlané mechem, lišejníkem a peřím.',
                brkoslav: 'Brkoslav severní si staví pevné hnízdo vysoko ve větvích jehličnanů a vystýlá ho mechem a srstí.',
                kralicek: 'Králíček obecný zavěšuje drobné kulovité hnízdo z mechu a pavučin pod konce větví smrků.',
                kane: 'Káně lesní staví velké hnízdo z větví vysoko v korunách listnatých i jehličnatých stromů.',
                orel: 'Orel mořský buduje obrovské hnízdo z větví, které používá a dostavuje mnoho let.',
                zluva: 'Žluva hajní zavěšuje hnízdo jako houpací síť do vodorovné vidlice větví vysoko v koruně stromu.',
                spacek: 'Špaček obecný hnízdí v dutinách stromů a v ptačích budkách, které vystýlá trávou, slámou a peřím.',
                strizlik: 'Střízlík obecný staví kulovité hnízdo z mechu a listí s vchodem ze strany, třeba mezi kořeny vyvráceného stromu.'
            },
            kroky: [
                { name: 'Základ z proutků', text: 'Proutky zapletené mezi větve. Hnízdo nespadne ani ve větru.', need: { proutky: 4 } },
                { name: 'Hlína na zpevnění', text: 'Mokrá hlína mezi proutky ztvrdne a hnízdo drží tvar.', need: { hlina: 4 } },
                { name: 'Výstelka z trávy', text: 'Suchá tráva dovnitř, aby vejce leželo v měkkém.', need: { 'sucha-trava': 4 } }
            ]
        }
    };
    const STAVBY_IDS = Object.keys(STAVBY);
    const HOME_STEPS = 3;
    const HOME_KEY = new RegExp(`^(${STAVBY_IDS.join('|')})\\|[1-${HOME_STEPS}]$`);
    // Strop kusů na domovy z her za den (všechny hry dohromady); péče a dárek ze Sovího lesa dají jednou denně kus navíc
    const HOME_DAY_CAP = 5;
    const homeNeed = (key) => { if (!HOME_KEY.test(key)) return {}; const [id, n] = key.split('|'); return { ...STAVBY[id].kroky[n - 1].need }; };
    // Kolik kroků stojí (po sobě od prvního) a jestli je domov postavený
    const homeStepsDone = (state, id) => { const bd = (state && state.bd) || {}; let n = 0; while (STAVBY[id] && n < HOME_STEPS && bd[`${id}|${n + 1}`]) n++; return n; };
    const homeBuilt = (state, id) => Boolean(STAVBY[id]) && homeStepsDone(state, id) >= HOME_STEPS;
    // Domovy, které by si druh žádal postavit, a věta proč
    const homesFor = (sp) => STAVBY_IDS.filter(id => STAVBY[id].for[sp]);
    // Vejce, které podle vzhledu patří do hnízda ve větvích
    const crownEgg = (c) => Boolean(c && !c.hatched && !c.end && c.re && STAVBY[CROWN].for[c.re.s]);
    const whyHome = (id, sp) => (STAVBY[id] && STAVBY[id].for[sp]) || '';

    const create = (ctx) => {
        const { addDays, balance, bump, clone, domovOwned, ensureDevice, fail, grant, has, hash, homeId, hostDomovy, isAdult, isDay, maxDay, needsOf, NESTS, started, TAJNE_IDS } = ctx;
        // Domov, který si tvor žádá: vylíhnutý, když hráč nemá žádný z domovů, kam se hodí, vejce jen hnízdo ve větvích ('' = nic nepotřebuje)
        const homeWanted = (state, c) => {
            if (crownEgg(c)) return c.w === 'memory' || domovOwned(state, CROWN) ? '' : CROWN;
            if (!c || !c.hatched || !c.sp || hostDomovy(c.sp).some(id => domovOwned(state, id))) return '';
            return homesFor(c.sp)[0] || '';
        };
        // Domovy, které teď jde stavět: napřed rozestavěné, pak hnízdo ve větvích, když na něj čeká vejce (líhne se 7 dní), a pak podle
        // toho, čí pták se vylíhl dřív. Stačí jeden vylíhnutý pták a stavba zůstane otevřená, i když mezitím dospěl nebo odešel. Hnízdo ve
        // větvích zůstane otevřené i tomu, kdo na něj už má proutky a z vejce se vylíhl někdo jiný.
        const homesToBuild = (state) => {
            const first = {};
            for (const c of Object.values((state && state.c) || {})) {
                const id = homeWanted(state, c);
                const day = c.hatched || '0000';
                if (id && (!first[id] || day < first[id])) first[id] = day;
            }
            if (!first[CROWN] && !domovOwned(state, CROWN) && balance(state).items.proutky > 0) first[CROWN] = '9999';
            for (const id of STAVBY_IDS) if (homeStepsDone(state, id) > 0 && !domovOwned(state, id)) first[id] = first[id] || '9999';
            return Object.keys(first).sort((a, b) => Number(homeStepsDone(state, b) > 0) - Number(homeStepsDone(state, a) > 0)
                || (first[a] < first[b] ? -1 : first[a] > first[b] ? 1 : STAVBY_IDS.indexOf(a) - STAVBY_IDS.indexOf(b)));
        };
        // Kus, který chybí jako další (domovy v pořadí stavby, kroky a druhy popořadě); '' = na všechno už materiál je
        const nextPiece = (state) => {
            const stock = { ...balance(state).items };
            for (const id of homesToBuild(state)) {
                for (const krok of STAVBY[id].kroky.slice(homeStepsDone(state, id))) {
                    for (const [mat, n] of Object.entries(krok.need)) {
                        if ((stock[mat] || 0) < n) return mat;
                        stock[mat] -= n;
                    }
                }
            }
            return '';
        };
        // Odměny za hry mají klíč „den|mat|domov|<otisk hry>“ (stejná hra na dvou telefonech dá kus jen jednou), péče a les pevný klíč dne
        const gameKey = (day) => `${day}|mat|domov|`;
        const homeMatsOn = (state, day) => Object.entries(state.g).filter(([key]) => key.startsWith(gameKey(day)))
            .reduce((sum, [, g]) => sum + HOME_MATS.reduce((n, id) => n + ((g.i && g.i[id]) || 0), 0), 0);
        // Kusy na domov za hru (key = klíč její odměny), péči ('pece') nebo dárek ze Sovího lesa ('les'): zapíše je rovnou do stavu
        // a vrátí { věc: počet } pro okno odměny, nebo null
        const homeDrop = (state, day, source, key = '', n = 1) => {
            if (!started(state) || !isDay(day) || !homesToBuild(state).length) return null;
            const game = source === 'hra';
            const got = {};
            for (let k = 0; k < n; k++) {
                if (game && homeMatsOn(state, day) >= HOME_DAY_CAP) break;
                const mat = nextPiece(state);
                if (!mat) break;
                const at = game ? `${gameKey(day)}${hash(`${key}|${k}`).toString(36)}` : `${day}|mat|domov-${source}`;
                if (has(state.g, at) || !grant(state, at, day, { i: { [mat]: 1 } })) break;
                got[mat] = (got[mat] || 0) + 1;
            }
            return Object.keys(got).length ? got : null;
        };
        // Dala by hra ten den kus na domov? (nabídka odměny za výhru v duelu)
        const homeNext = (state, day) => started(state) && homesToBuild(state).length > 0 && homeMatsOn(state, day) < HOME_DAY_CAP && Boolean(nextPiece(state));
        // Dva seznamy { věc: počet } dohromady (null = nic)
        const joinCounts = (a, b) => {
            if (!a || !b) return a || b || null;
            const out = { ...a };
            for (const [id, k] of Object.entries(b)) out[id] = (out[id] || 0) + k;
            return out;
        };
        // Okno odměny ukáže kusy na domov spolu s ostatními věcmi (ve stavu jsou pod vlastním klíčem)
        const withDrop = (out, drop) => (out && drop ? { ...out, i: joinCounts(out.i, drop) } : out);
        // Mláďata, pro která se domov staví: bydlí na stromě, v Tajemném hnízdě nebo čekají u babičky
        const PLACES = [...NESTS, ...TAJNE_IDS, 'wait'];
        // Do hnízda ve větvích i vejce: napřed to, které už někde leží, pak mládě a naposled vejce ze skladu
        const eggFor = (id, c) => id === CROWN && crownEgg(c) && [...NESTS, ...TAJNE_IDS, 'sklad'].includes(c.w);
        const rank = (c) => (c.hatched ? 1 : c.w === 'sklad' ? 2 : 0);
        const homeKids = (state, id) => Object.keys(state.c).filter(key => { const c = state.c[key]; return eggFor(id, c) || (c.hatched && !isAdult(c) && PLACES.includes(c.w) && Boolean(STAVBY[id].for[c.sp])); })
            .sort((a, b) => rank(state.c[a]) - rank(state.c[b]) || PLACES.indexOf(state.c[a].w) - PLACES.indexOf(state.c[b].w) || (state.c[a].hatched < state.c[b].hatched ? -1 : state.c[a].hatched > state.c[b].hatched ? 1 : a < b ? -1 : 1));
        // Přehled stavby domova pro okno Stavba domova a cedulku ve scéně: want = který domov (jinak první v pořadí)
        const homeInfo = (state, today = '', want = '') => {
            const list = homesToBuild(state);
            if (!list.length) return null;
            const id = list.includes(want) ? want : list[0];
            const items = balance(state).items;
            const have = Object.fromEntries(HOME_MATS.map(mat => [mat, Math.max(0, items[mat] || 0)]));
            // Materiál patří napřed domovům, které jsou v pořadí dřív, ať počty v okně sedí s tím, co hry dávají
            const free = { ...have };
            for (const other of list.slice(0, list.indexOf(id))) {
                for (const krok of STAVBY[other].kroky.slice(homeStepsDone(state, other))) for (const [mat, n] of Object.entries(krok.need)) free[mat] = Math.max(0, free[mat] - n);
            }
            const done = homeStepsDone(state, id);
            const stages = STAVBY[id].kroky.map((krok, i) => ({ ...krok, n: i + 1, done: i < done, day: ((state.bd || {})[`${id}|${i + 1}`]) || '' }));
            const current = stages[done];
            const sum = (need) => Object.values(need).reduce((n, k) => n + k, 0);
            const missing = Object.fromEntries(Object.entries(current.need).map(([mat, n]) => [mat, Math.max(0, n - free[mat])]));
            const total = stages.reduce((n, krok) => n + sum(krok.need), 0);
            const left = { ...free };
            let got = 0;
            for (const krok of stages) {
                if (krok.done) { got += sum(krok.need); continue; }
                for (const [mat, n] of Object.entries(krok.need)) { const k = Math.min(n, left[mat]); got += k; left[mat] -= k; }
            }
            const kids = homeKids(state, id);
            const kinds = [...new Set(Object.values(state.c).filter(c => c.hatched && homeWanted(state, c) === id).map(c => c.sp))];
            return {
                id, list, stage: done, stages, current, have: free, missing, can: Object.values(missing).every(n => !n), got, total, pct: Math.min(99, Math.floor(got / total * 100)),
                kids, why: kinds.map(sp => whyHome(id, sp)), day: isDay(today) ? { got: homeMatsOn(state, today), cap: HOME_DAY_CAP } : null
            };
        };
        // Postavit další krok domova. Po třetím je domov hráčův navždy a mládě (do hnízda ve větvích i vejce), pro které se stavěl (kid = z jehož hnízda hráč okno
        // otevřel, jinak první v pořadí), se do něj hned přestěhuje. Dospělí a ostatní mláďata zůstanou, kde jsou.
        const buildHome = (input, today, id, kid = '', now = Date.now()) => {
            if (!started(input) || !isDay(today)) return fail(input, 'Hnízdo zatím nemáš.');
            const info = homeInfo(input, today, id);
            if (!info || info.id !== id) return fail(input, 'Tenhle domov už stojí.');
            if (!info.can) return fail(input, 'Na tenhle krok ještě chybí materiál.');
            const state = clone(input);
            state.bd = { ...(state.bd || {}), [`${id}|${info.stage + 1}`]: today };
            ensureDevice(state);
            const done = homeBuilt(state, id);
            let moved = '';
            let from = '';
            if (done && !homeId(state, id)) {
                const kids = homeKids(state, id);
                moved = kids.includes(kid) ? kid : kids[0] || '';
                if (moved) {
                    const c = state.c[moved];
                    from = c.w;
                    // Mládě od babičky: péče i úklid se počítají od včerejška (stejně jako při cestě do hnízda, nest-trznice.js moveToNest)
                    if (from === 'sklad') c.vl = maxDay(c.vl, today);
                    if (from === 'wait') for (const need of [...needsOf({ ...c, w: id }), 'uklid']) c.done[need] = maxDay(c.done[need], addDays(today, -1));
                    c.w = id; c.st = ''; c.at = bump(c.at, now);
                }
            }
            return { state, ok: true, id, stage: info.stage + 1, done, moved, from };
        };
        return { homeWanted, homesToBuild, homeMatsOn, homeNext, homeDrop, withDrop, joinCounts, homeInfo, buildHome };
    };
    return { CROWN, crownEgg, HOME_MATS, STAVBY, STAVBY_IDS, HOME_STEPS, HOME_DAY_CAP, HOME_KEY, homeNeed, homeStepsDone, homeBuilt, homesFor, whyHome, create };
});
