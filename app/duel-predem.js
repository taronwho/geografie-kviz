// Karetní duel: obrázky hry předem (docs/sovicka/85-karetni-duel.md, oddíl 85.42). Jakmile hráč vidí dlaždici duelu a skripty hry jsou
// načtené (duel-nacteni.js warm), stáhnou se na pozadí obrázky plochy, karet, symbolů a soupeřů, ať se po klepnutí nic nedokresluje.
// Pravidla jsou stejná jako u Hnízda (nest-predem.js, oddíl 52): service worker je uloží, stahuje se jen, co chybí, na mobilních datech
// jen to, co je vidět v každé hře (core), při úspoře dat a na 2G nic. Tvory má na starost Hnízdo a karty z alba duel-karta-alba-ui.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        root,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-symboly.js') : root.MudrlantDuelSymboly,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./nest-predem.js') : root.MudrlantNestPredem
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelPredem = api;
})(typeof self !== 'undefined' ? self : this, (root, K, Symboly, Karta, Predem) => {
    'use strict';
    const list = (prefix, names) => names.split(' ').map(name => `${Karta.ART}/${prefix}-${name}.webp`);
    const one = (...names) => names.map(name => `${Karta.ART}/${name}.webp`);
    const GROUPS = 'bajni bezobratli plazi ptaci savci sovy';

    // Co je vidět v každé hře od první chvíle: plocha, lucerny, čísla, znaky, symboly a soupeři (asi 0,75 MB)
    const core = [...one('podstavec', 'rub', 'ctyrlistek', 'oblacek', 'korunka'), ...list('plocha', 'den noc'), ...list('ram', 'hrac souper'),
        ...list('stat', 'utok vydrz'), ...list('lucerna', 'sviti zhasnuta zlata'), ...list('skupina', GROUPS),
        ...list('drahokam', 'bezna vzacna supervzacna legendarni'), ...list('typ', 'tvor vedeni prostredi lest'),
        ...list('stav', 'jed lest skryty spanek stit straz unava'), ...one(...Object.values(Symboly.FILES)),
        ...list('souper', 'zajic veverka jezevec liska rys krkavec'), ...list('mudrlant', 'rozhodci otazka fandi')];
    // Zbytek jen na Wi-Fi: ilustrace karet a vajec, pozadí skupin, efekty, výrazy hrdinů a okno výsledku (asi 2 MB)
    const rest = [...[...K.OTHER_IDS, ...K.DIVINE_IDS, ...K.EGG_IDS, ...Object.keys(K.TOKENS)].map(Karta.illustrationOf), ...K.EGG_IDS.map(Karta.crackedOf),
        ...list('pozadi', GROUPS), ...list('efekt', 'drap dym jiskry leceni stit vlna zablesk zasah'), ...list('list', 'briza buk dub javor'),
        ...list('pirko', 'bile rezave sede zlate'), ...[...Object.keys(K.BOTS), 'rozhodci'].flatMap(id => list(`vyraz-${id}`, 'zavrene smutne')),
        ...list('vysledek', 'vyhra remiza prohra')];
    const urls = (onlyCore = false) => [...new Set(onlyCore ? core : [...core, ...rest])];

    // Jednou za spuštění aplikace. env = okno (testy si dají vlastní)
    let started = false;
    const start = async (env = root) => {
        if (started || !Predem || !env.navigator || typeof env.fetch !== 'function') return 0;
        // Automatické testy v prohlížeči nestahují na pozadí (stejně jako nest-predem.js)
        if (env.navigator.webdriver && !env.__mudrlantPredem) return 0;
        const how = Predem.plan(env.navigator.connection);
        const worker = env.navigator.serviceWorker;
        // Bez service workeru by se obrázky neuložily
        if (!how || !env.caches || !worker || !worker.controller) return 0;
        started = true;
        try {
            const keys = await Promise.all((await env.caches.keys()).map(name => env.caches.open(name).then(cache => cache.keys())));
            const wanted = Predem.missing(urls(how.core), keys.flat().map(request => request.url), env.document.baseURI);
            await Predem.warm(wanted, (url, init) => env.fetch(url, init), how.parallel);
            return wanted.length;
        } catch (e) { started = false; return 0; }
    };
    return { urls, start };
});
