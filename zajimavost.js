// Zajímavost dne v žárovce u sovy, „Tento den v dějinách“ (docs/sovicka/159-zajimavosti.md): předem připravené a ověřené texty, jeden na
// každý den roku včetně 29. února. Data jsou po měsících v data/zajimavosti/<MM>.json, klíč je den „01“ až „31“. Texty jsou každý rok
// stejné, jen „před kolika lety“ se počítá z roku události. Tady je jen logika bez DOMu: soubor měsíce, výběr dne a řádky okna.
// Okno a žárovku má app.js (loadDailyFact, openFact). Načítá se v index.html před app.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantZajimavost = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const MONTHS = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
    // Odkaz jen na článek české Wikipedie, bez znaků, které by mohly ukončit atribut
    const URL_RE = /^https:\/\/cs\.wikipedia\.org\/wiki\/[^\s"'<>\\]+$/;
    // Den „RRRR-MM-DD“ (quiz-core.js getDayKey) na části, neexistující den je null (29. únor jen v přestupném roce)
    const parts = (day) => {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
        if (!match) return null;
        const [year, month, date] = match.slice(1).map(Number);
        const real = new Date(Date.UTC(year, month - 1, date));
        return real.getUTCMonth() === month - 1 && real.getUTCDate() === date ? { year, month, date } : null;
    };
    // Soubor měsíce, do kterého den patří
    const fileFor = (day) => (parts(day) ? `data/zajimavosti/${day.slice(5, 7)}.json` : '');
    // Tvar jedné zajímavosti: poškozený nebo cizí soubor žárovku nerozsvítí. Přesné délky a pravidla textů hlídá scripts/zajimavosti.js
    const text = (value, max) => typeof value === 'string' && value.trim() !== '' && value.length <= max;
    const valid = (fact) => Boolean(fact) && typeof fact === 'object' && Number.isInteger(fact.year) && fact.year > 0
        && text(fact.title, 200) && text(fact.text, 2000) && text(fact.page, 200) && text(fact.url, 300) && URL_RE.test(fact.url);
    // Zajímavost dne z načteného souboru měsíce, nebo null
    const pick = (month, day) => {
        if (!parts(day) || !month || typeof month !== 'object') return null;
        const fact = month[day.slice(8)];
        return valid(fact) ? fact : null;
    };
    // „před rokem“, „před 131 lety“, „před 1 947 lety“ (po „před“ je vždy sedmý pád, takže 2 i 131 mají stejný tvar „lety“). Letošní
    // událost (nebo zařízení s posunutým datem) nemá nic
    const ago = (years) => (years === 1 ? 'před rokem' : years > 1 ? `před ${String(years).replace(/\B(?=(\d{3})+$)/g, '\u00a0')} lety` : '');
    // Řádek pod titulkem: „před 131 lety · 4. ledna 1896“
    const whenLine = (fact, day) => {
        const today = parts(day);
        if (!today || !fact) return '';
        return [ago(today.year - fact.year), `${today.date}. ${MONTHS[today.month - 1]} ${fact.year}`].filter(Boolean).join(' · ');
    };
    // Řádek pod odkazem: odkud to je a jak text vznikl
    const sourceLine = (fact) => `Zdroj: Wikipedie, článek ${fact.page}. Text připravila umělá inteligence, údaje jsou ověřené ve dvou zdrojích.`;
    return { MONTHS, URL_RE, parts, fileFor, valid, pick, ago, whenLine, sourceLine };
});
