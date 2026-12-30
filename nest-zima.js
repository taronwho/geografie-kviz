// Zima ve hnízdě na stromě a ve skále (docs/sovicka/206-zasnezena-hnizda.md): od prosince do února sníh chvílemi napadne a zase
// sleze. O Vánocích leží vždycky. Rozhoduje jen pražský den, takže všichni hráči mají stejné počasí a při každém otevření sedí.
(function (root) {
    'use strict';
    const MISTA = ['nest', 'lipa', 'skala'];
    const OBDOBI = 4;
    const cislo = (day) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000);
    const nahoda = (n, sul) => {
        const x = Math.sin(n * 127.1 + sul * 311.7) * 43758.5453;
        return x - Math.floor(x);
    };
    // Leží sníh: čtyřdenní období, asi dvě ze tří se sněhem; od 20. prosince do 6. ledna pořád
    const lezi = (day) => {
        if (!/^\d{4}-(12|01|02)-\d\d$/.test(day || '')) return false;
        const md = day.slice(5);
        if (md >= '12-20' || md <= '01-06') return true;
        return nahoda(Math.floor(cislo(day) / OBDOBI), 1) < 0.65;
    };
    // Padá: jen když leží, zhruba obden
    const pada = (day) => lezi(day) && nahoda(cislo(day), 2) < 0.5;

    // Dnešní den dodá ovladač Hnízda (nest-ui.js). Bez něj, třeba v testech logiky, je všude obyčejná podoba
    let den = () => '';
    const napoj = (zdroj) => { den = zdroj; };
    const api = {
        MISTA, lezi, pada, napoj,
        zasnezeno: (place) => MISTA.includes(place) && lezi(den()),
        snezi: (place) => MISTA.includes(place) && pada(den())
    };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestZima = api;
})(typeof window !== 'undefined' ? window : globalThis);
