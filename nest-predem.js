// Obrázky Hnízda předem (docs/sovicka/52-obrazky-predem.md): chvíli po spuštění aplikace, když prohlížeč nemá co dělat, se na pozadí
// stáhnou obrázky, které hráč nejspíš uvidí, až klepne: tvorové a vejce doma, společné obrázky oken, scény míst, předměty, les,
// podklady a písma karet, výrazy tvorů v lese, sklad, okno Mudrlanta a scény na další denní dobu. Service worker je uloží do
// mezipaměti obrázků, která přežije nasazení (sw.js IMAGE_CACHE), takže okno je pak ukáže hned. Stahuje se jen to, co v mezipaměti
// chybí, takže od druhého spuštění skoro nic. Na mobilních datech jen to nejdůležitější, při úspoře dat a na 2G nic. Kdo nemá
// Hnízdo, nestahuje nic. Na konci dostane service worker zprávu obrazky-obnov: obrázky překreslené poslední verzí stáhne znovu.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPredem = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Výrazy jsou vrstvy jen s očima přes tělo (nest-ui.js owlPic), mrk = mrknutí
    const FACES = ['zavrene', 'stastne', 'smutne', 'velke', 'mrk'];
    const MAX = 1500;       // nejvýš adres za jedno stahování
    const CORE_MAX = 300;   // totéž na mobilních datech (jen skupiny CORE)
    const DELAY = 2500;     // čekání po spuštění
    const AGAIN = 30 * 60 * 1000; // po návratu do aplikace nejdřív za 30 minut (nová denní doba, noví tvorové, nová verze)
    const YIELD = 1200;     // po klepnutí stahování na chvíli počká, ať má linku to, co hráč otevřel
    const QUIET = 3000;     // malé karty alba se kreslí, až na telefon tak dlouho nikdo nesáhl (jedna karta zabere procesor)
    const CARDS = 12;       // a nejvýš tolik karet najednou (dva listy alba)
    const KEY = 'mudrlant.hnizdo-predem';
    const TODS = ['den', 'soumrak', 'noc'];

    // Společné obrázky oken Hnízda (icons/hnizdo/<jméno>.webp). Úplnost malých skupin hlídá tests/nest-predem.test.js: nový soubor
    // ikona-*, zalozka-*, album-*, atlas-*, burza-*, ozdoba-*, textura-*, balicek-*, denni-*, pericko*, pericka-* patří sem.
    const COMMON = [
        'pericko', 'pericka-hromadka', 'textura-pergamen', 'textura-drevo', 'textura-mech', 'denni-balicek',
        'ikona-hnizdo', 'ikona-trznice', 'ikona-sklad', 'ikona-album', 'ikona-vyzdoba', 'ikona-fotak', 'ikona-partak-strazce', 'ikona-pouto',
        'ikona-za-partaka', 'ikona-za-strazce', 'ikona-prestehovat', 'ikona-do-lesa', 'ikona-do-hnizda', 'ikona-talent', 'ikona-moudrost',
        'ikona-odvaha', 'ikona-hravost', 'prechod-kmen', 'pomocnik-babicka-sova', 'mudrlant-vejce', 'darek-od-sovy',
        'zalozka-hlad', 'zalozka-cistota', 'zalozka-nalada', 'zalozka-odpocinek', 'zalozka-voda', 'zalozka-olej', 'zalozka-teplo', 'zalozka-leky',
        'zalozka-uklid', 'zalozka-uceni', 'zalozka-zima', 'zalozka-domov', 'zalozka-hlidani', 'zalozka-posily',
        'album-list', 'album-roh', 'album-krouzky', 'album-erb', 'ozdoba-list', 'ozdoba-vetvicka',
        'burza-trziste', 'burza-nabidky', 'burza-moje', 'burza-kamaradi', 'burza-historie', 'burza-drazba', 'burza-cena', 'burza-pecet',
        'balicek-obal', 'balicek-obal-maska', 'atlas-mech', 'atlas-samet', 'atlas-trava'
    ];

    // Obrázky jednoho tvora nebo vejce, jak je kreslí scéna (nest-ui.js thumb, eggImg)
    const creatureArt = (Nest, c, full) => {
        if (!c) return [];
        if (!c.hatched) {
            const look = Nest.eggLook(c);
            const egg = Nest.lookArt(look);
            return [egg, ...Nest.eggLayers(look).flatMap(l => [l.mask, l.shade]).filter(Boolean), ...(full ? [Nest.maskArt(egg)] : [])];
        }
        const look = Nest.lookOf(c);
        const phase = Nest.phaseOf(c);
        const body = Nest.owlArt(look, phase);
        if (!full) return [body];
        const wings = Nest.wingArt(look, phase);
        const moods = Nest.moodArt ? FACES.map(face => Nest.moodArt(look, phase, face)).filter(Boolean) : [];
        return [body, ...moods, ...FACES.map(face => Nest.owlArt(look, phase, face)), Nest.maskArt(body), ...(wings ? [wings, Nest.maskArt(wings)] : [])];
    };

    // Okno převzetí (nest-realvejce-ui.js): vejce a vrstvy tří návrhů nátěru, které hráč uvidí hned po otevření Hnízda
    const coatArt = (Nest, state, id) => (Nest.realOffers ? Nest.realOffers(state, id) : [])
        .flatMap(offer => Nest.eggLayers(Nest.eggLook(state.c[id], offer)).flatMap(l => [l.mask, l.shade])).filter(Boolean);

    // Skupiny adres v pořadí důležitosti: [{ id, core, list }]; core = stáhne se i na mobilních datech. art = obrázky, které znají
    // jen části obrazovky (nest-ui.js): front(místo, doba) přední vrstva scény, mess(místo, druh) nepořádek, trip(doba) přechod
    // do lesa, forest(doba) pozadí lesa, places(stav) místa, která hráč má, cards(stav) podklady a písma jeho karet, owl() ikony
    // v okně Mudrlanta, reveal(stav) karty, které se odhalí příště. Co chybí, vynechá se.
    const groups = (Nest, state, tod, art = {}) => {
        if (!state || !state.c || !Object.keys(state.c).length) return [];
        const get = (name, ...args) => (art[name] ? art[name](...args) || [] : []);
        const all = (ids, full) => ids.flatMap(id => creatureArt(Nest, state.c[id], full));
        const scene = (place, when) => [Nest.sceneArt(place, when), ...get('front', place, when)];
        const home = Nest.HOMES.map(place => [place, Nest.homeId(state, place)]).filter(([, id]) => id && state.c[id]);
        const places = art.places ? art.places(state) : home.map(([place]) => place);
        const forest = Nest.forest(state);
        const next = TODS[(TODS.indexOf(tod) + 1) % TODS.length];
        const taking = Nest.realPending ? Nest.realPending(state) : [];
        const eggs = [...Nest.stored(state), ...Nest.waiting(state)];
        // Potřeba navíc skupiny tvora s vlastním obrázkem (zima pod vodou: lopatka na sníh, nest-skupiny.js SKUPINY_NEEDS)
        const extras = home.map(([, id]) => (Nest.needOf ? Nest.needOf('zima', state.c[id].sp).art : '')).filter(Boolean).map(name => `${Nest.ART}/${name}.webp`);
        return [
            { id: 'odhaleni', core: true, list: get('reveal', state) },
            { id: 'doma', core: true, list: [...taking.flatMap(id => [...creatureArt(Nest, state.c[id], true), ...coatArt(Nest, state, id)]), ...home.flatMap(([place, id]) => [...creatureArt(Nest, state.c[id], true), ...scene(place, tod), ...(state.c[id].hatched ? get('mess', place, state.c[id].sp) : [])]), ...extras] },
            { id: 'okna', core: true, list: [...COMMON.map(name => `${Nest.ART}/${name}.webp`), ...get('trip', tod)] },
            { id: 'mista', core: true, list: places.flatMap(place => scene(place, tod)) },
            { id: 'predmety', core: true, list: [...Nest.ITEM_IDS, ...(Nest.homesToBuild(state).length ? Nest.HOME_MATS : [])].map(Nest.itemArt) },
            { id: 'les', core: true, list: forest.length ? [...get('forest', tod), ...all(forest, false)] : [] },
            { id: 'karty', core: false, list: get('cards', state) },
            { id: 'tvorove', core: false, list: all(forest, true) },
            { id: 'sklad', core: false, list: [...all(eggs, true), ...eggs.filter(id => Nest.realFree && Nest.realFree(state.c[id])).flatMap(id => coatArt(Nest, state, id))] },
            { id: 'mudrlant', core: false, list: get('owl') },
            { id: 'pozdeji', core: false, list: [...home.flatMap(([place]) => scene(place, next)), ...get('trip', next), ...(forest.length ? get('forest', next) : []), ...places.flatMap(place => scene(place, next))] }
        ];
    };

    // Seznam adres bez opakování; core = jen to nejdůležitější (mobilní data)
    const urls = (Nest, state, tod, art, core = false) => [...new Set(groups(Nest, state, tod, art)
        .filter(group => group.core || !core).flatMap(group => group.list).filter(Boolean))].slice(0, core ? CORE_MAX : MAX);

    // Co a jak stahovat na tomhle připojení (navigator.connection): null = nic (úspora dat, 2G), core = jen to nejdůležitější,
    // parallel = kolik naráz. Bez údaje (iPhone, počítač) jako na Wi-Fi.
    const plan = (conn) => {
        const c = conn || {};
        if (c.saveData || /2g$/.test(c.effectiveType || '')) return null;
        return c.type === 'cellular' || c.effectiveType === '3g' ? { core: true, parallel: 3 } : { core: false, parallel: 6 };
    };

    // Stáhne adresy po parallel naráz s nízkou prioritou (tělo se přečte celé, ať se uloží); chyby nevadí. gate() = slib, na který se
    // před každou další adresou počká (hráč právě klepl)
    const warm = (list, fetcher, parallel = 3, gate = null) => {
        let next = 0;
        const one = () => {
            if (next >= list.length) return Promise.resolve();
            return Promise.resolve(gate ? gate() : null).then(() => {
                if (next >= list.length) return null;
                const url = list[next++];
                return Promise.resolve().then(() => fetcher(url, { priority: 'low' })).then(response => (response && response.ok ? response.blob() : null)).catch(() => null).then(one);
            });
        };
        return Promise.all(Array.from({ length: Math.min(parallel, list.length) }, one));
    };

    // Adresy, které v mezipaměti obrázků ještě nejsou (i s parametry ?v=, jako je hledá service worker)
    const missing = (list, stored, base) => { const have = new Set(stored); return list.filter(url => !have.has(new URL(url, base).href)); };

    // Krátký otisk seznamu (stejný seznam týž den se znovu nestahuje, když prohlížeč nemá service worker)
    const sign = (list) => {
        let h = 0;
        for (const ch of list.join('|')) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
        return `${list.length}:${(h >>> 0).toString(36)}`;
    };

    // Práce v klidu jedna po druhé: před každou se počká, až calm() dovolí (nejvýš tries pokusů po step ms, pak se skončí)
    const quietly = async (jobs, calm, { step = 500, tries = 120, rest = 300 } = {}) => {
        const nap = (ms) => new Promise(resolve => setTimeout(resolve, ms));
        let done = 0;
        for (const job of jobs) {
            let left = tries;
            while (!calm()) { if (--left < 0) return done; await nap(step); }
            try { await job(); done++; } catch (e) { /* karta se nakreslí až v albu */ }
            await nap(rest);
        }
        return done;
    };

    let started = false;
    let drawCards = null;
    // Hnízdo na obrazovce (nest-ui.js po vykreslení): za chvíli klidu se dokreslí malé karty alba
    const cardsSoon = () => { if (drawCards) drawCards(); };
    // deps: Nest, load() = stav Hnízda, tod() = denní doba scény, day() = dnešek, art = obrázky částí obrazovky (viz groups),
    // cards(limit) = slib s prací na malých kartách alba, idle() = na obrazovce je Hnízdo nebo hlavní nabídka bez okna (ne hra)
    const start = (deps) => {
        if (started || typeof window === 'undefined' || typeof fetch !== 'function') return false;
        started = true;
        // Automatické testy v prohlížeči (navigator.webdriver) bez stahování na pozadí, ať neměří cizí provoz; zkouška ho zapne přes __mudrlantPredem
        if (navigator.webdriver && !window.__mudrlantPredem) return false;
        const worker = navigator.serviceWorker;
        const cached = Boolean(worker && window.caches);
        let running = false;
        let doneAt = 0;
        let touched = 0; // kdy hráč naposledy sáhl na telefon
        const touch = () => { touched = Date.now(); };
        const gate = () => { const wait = touched + YIELD - Date.now(); return wait > 0 ? new Promise(resolve => setTimeout(resolve, wait)).then(gate) : null; };
        const calm = () => !document.hidden && !running && Date.now() - touched > QUIET && deps.idle();
        // Malé karty alba v klidu (jen na Wi-Fi, ať se kvůli nim nestahují podklady a písma na mobilních datech)
        let drawing = false;
        const draw = async () => {
            const how = plan(navigator.connection);
            // Karta k odhalení se nakreslí i na mobilních datech (soubory už se stáhly první), stačí chvilka bez dotyku
            if (how && deps.reveal && !document.hidden && deps.idle()) await Promise.resolve().then(() => deps.reveal()).catch(() => {});
            if (drawing || !window.caches || !deps.cards || !how || how.core) return;
            drawing = true;
            try {
                await new Promise(resolve => setTimeout(resolve, QUIET));
                await quietly(await deps.cards(CARDS), calm);
            } catch (e) { /* karty se nakreslí v albu */ }
            drawing = false;
        };
        drawCards = draw;
        const pick = (how) => {
            try { return urls(deps.Nest, deps.load(), deps.tod(), deps.art, how.core); } catch (e) { return []; }
        };
        // Co už v telefonu je: mezipaměť obrázků (mudrlant-obrazky-v1) a soubory základu aplikace (mezipaměť verze), ne malé karty alba
        const storedUrls = async () => {
            const names = (await caches.keys()).filter(name => !/^mudrlant-album-/.test(name));
            const keys = await Promise.all(names.map(name => caches.open(name).then(cache => cache.keys())));
            return keys.flat().map(request => request.url);
        };
        const run = async () => {
            const how = plan(navigator.connection);
            if (!how) return;
            // Stránka zatím bez service workeru (první spuštění): stažené by se neuložilo, počká se na controllerchange
            if (cached && !worker.controller) return;
            let list = pick(how);
            if (list.length) {
                const mark = `${deps.day()}|${sign(list)}`;
                if (cached) list = missing(list, await storedUrls(), document.baseURI);
                else { try { if (localStorage.getItem(KEY) === mark) list = []; } catch (e) { /* bez úložiště se stáhne vždy */ } }
                await warm(list, (url, init) => fetch(url, init), how.parallel, gate);
                try { localStorage.setItem(KEY, mark); } catch (e) { /* nic */ }
                doneAt = Date.now();
            }
            // Obrázky, které nová verze překreslila, stáhne service worker znovu (sw.js refreshImages, jednou za verzi); jen uložené,
            // takže bez Hnízda skoro nic. Na mobilních datech se vymění, až když se ukážou.
            if (cached && !how.core && worker.controller) worker.controller.postMessage({ type: 'obrazky-obnov' });
        };
        const later = () => setTimeout(() => {
            const go = () => {
                if (running) return;
                running = true;
                run().catch(() => {}).then(() => { running = false; draw(); });
            };
            if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 5000 }); else go();
        }, DELAY);
        for (const type of ['pointerdown', 'touchend', 'wheel', 'keydown']) window.addEventListener(type, touch, { passive: true, capture: true });
        document.addEventListener('visibilitychange', () => { if (!document.hidden && !running && Date.now() - doneAt > AGAIN) later(); });
        if (cached && !worker.controller) worker.addEventListener('controllerchange', later, { once: true }); else later();
        return true;
    };

    return { FACES, MAX, CORE_MAX, AGAIN, KEY, COMMON, creatureArt, coatArt, groups, urls, plan, warm, missing, sign, quietly, cardsSoon, start };
});
