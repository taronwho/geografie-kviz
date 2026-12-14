// Hnízdo: obaly dárků (oddíl 34c, docs/sovicka/34c-rozbaleni-darku.md), část logiky nest.js. Správce v okně Od Mudrlanta › Dárek vybere,
// v jakém obalu dárek přijde (Vzhled dárku); výchozí obal podle dne (Vánoce, Nový rok, Velikonoce, Valentýn, jinak Obyčejný), správce
// ho může změnit. Server obal uloží s dárkem (blok 70, nest_admin_grants.wrap) a vrátí ho ve schránce; dárek od přítele obal nemá
// a rozbalí se v Obyčejném. Barvy obalu (pozadí, záře, konfety) jsou v src/input.css (.hn-wrap-<id>), obrázky icons/hnizdo/darek-<id>.webp.
// nest.js volá create(ctx): ctx dává pomocníky nest.js (easter = Velikonoční neděle), výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestObaly = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { addDays, easter, has, isDay } = ctx;
    // Pořadí ve výběru; název je přídavné jméno k slovu obal („Vánoční obal“). Stejný seznam hlídá server (nest_admin_wraps, blok 70).
    const WRAPS = {
        mudrlant: { name: 'Obyčejný' },
        vanoce: { name: 'Vánoční' },
        'novy-rok': { name: 'Novoroční' },
        velikonoce: { name: 'Velikonoční' },
        valentyn: { name: 'Valentýnský' },
        narozeniny: { name: 'Narozeninový' },
        leto: { name: 'Prázdninový' },
        slavnostni: { name: 'Slavnostní' }
    };
    const WRAP_IDS = Object.keys(WRAPS);
    const WRAP_DEFAULT = 'mudrlant';
    const cleanWrap = (id) => (typeof id === 'string' && has(WRAPS, id) ? id : WRAP_DEFAULT);
    const wrapArt = (id) => `icons/hnizdo/darek-${cleanWrap(id)}.webp`;
    // Obal podle dne (správce ho může změnit): 1.–26. 12. Vánoční, 27. 12.–6. 1. Novoroční, týden před Velikonoční nedělí až
    // Velikonoční pondělí Velikonoční, 7.–14. 2. Valentýnský, jinak Obyčejný
    const wrapForDay = (day) => {
        if (!isDay(day)) return WRAP_DEFAULT;
        const md = day.slice(5);
        if (md >= '12-01' && md <= '12-26') return 'vanoce';
        if (md >= '12-27' || md <= '01-06') return 'novy-rok';
        const sunday = easter(Number(day.slice(0, 4)));
        if (day >= addDays(sunday, -7) && day <= addDays(sunday, 1)) return 'velikonoce';
        if (md >= '02-07' && md <= '02-14') return 'valentyn';
        return WRAP_DEFAULT;
    };
    return { WRAPS, WRAP_IDS, WRAP_DEFAULT, cleanWrap, wrapArt, wrapForDay };
});
