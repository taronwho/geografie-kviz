// Hádej, kde jsem: směr tak, jak ho hráč vidí na mapě světa (revize 24. 12. 2026, od hádanky 26. 12. 2026, ve volné hře hned,
// RULES_V4_FROM v hadej-kde-opravy.js). Dřív se směr počítal nejkratší cestou po kouli: z Prahy do Los Angeles vyšel severozápad,
// i když Los Angeles leží na mapě jihozápadně, a karta tipu tak odporovala nápovědě „Ležím jižněji než Praha.“.
// Úhel spojnice na Mercatorově mapě (stálý kurz): 0 = sever, po směru hodinových ručiček. Vlastnost, o kterou jde: místo severněji
// má směr vždy se severní složkou a místo východněji s východní, takže strana světa nikdy neodporuje zeměpisné šířce ani délce.
// Datová hranice: směr jde po mapě s okrajem u 180. poledníku. Přes okraj jen tehdy, když by cesta po mapě měla víc než 210 stupňů
// délky (cesta přes okraj méně než 150). Z Tokia je Havaj 6 200 km na východ, na západ přes celou mapu by to bylo k Africe.
// Mezi 150 a 180 stupni jsou obě cesty podobně dlouhé, tam zůstává mapa (Praha a Samoa: na západ, jako „západně od nultého
// poledníku“). Stejných 150 stupňů má i nápověda „východněji než Praha“ (hadej-kde-napovedy.js).
// Popis: docs/sovicka/111-hadej-kde-revize.md. Testy: tests/hadej-kde-mapa.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory();
    if (isNode) module.exports = api;
    else root.MudrlantHadejKdeMapa = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const RAD = Math.PI / 180;
    // Mercatorova mapa končí u pólů, dál se šířka bere jako 85 stupňů (jen Antarktida)
    const LAT_MAX = 85;
    // Největší rozdíl délek po mapě, větší se bere přes datovou hranici
    const EDGE = 210;
    // Šířka na Mercatorově mapě ve stupních délky (u rovníku stejné měřítko)
    const mercator = (la) => {
        const lat = Math.max(-LAT_MAX, Math.min(LAT_MAX, la)) * RAD;
        return Math.log(Math.tan(Math.PI / 4 + lat / 2)) / RAD;
    };
    // Rozdíl délek po mapě, kladný na východ (-210 až 210)
    const lonStep = (from, to) => {
        const plain = to - from;
        return plain > EDGE ? plain - 360 : plain < -EDGE ? plain + 360 : plain;
    };
    const angle = (dx, dy) => (Math.atan2(dx, dy) / RAD + 360) % 360;
    // Směr od místa from k místu to ve stupních
    const bearing = (from, to) => angle(lonStep(from.lo, to.lo), mercator(to.la) - mercator(from.la));
    return { LAT_MAX, EDGE, mercator, lonStep, angle, bearing };
});
