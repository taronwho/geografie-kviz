// Hádej, kde jsem: napsaný tip mimo data hry, který sedí na město nebo část státu hledaného místa (hlášení hráče 22. 12. 2026:
// „Hádal jsem správné město a neuznalo to, že jsem na správném místě.“, Herkulova věž a napsané „a Coruna“, A Coruña ve hře
// jako místo není). Zápis zůstává ['t', text], vyhodnocení se jen dopočítá, takže body, výsledek ani pořadí se nemění.
// Shoda: bez diakritiky a velikosti písmen, bez členu na začátku (a, la, el, the a další) a s překlepem jako v našeptávači (od 4 znaků
// jedno písmeno, od 8 znaků dvě).
//   - město hledaného místa (pole c, u místa ve městě z dat jeho jméno): stejně jako tip města z nabídky (inside: 'mesto',
//     „Jsem v tomto městě.“). Když pole c nese spíš část státu nebo stát (Kalifornie, Yorkshire, Graubünden), jen „Jsem v této
//     oblasti.“ (inside: 'oblast'), protože o městě by to nebyla pravda.
//   - část státu (pole rg, třeba Galicie): inside: 'oblast'.
// Platí od pravidel 22. 12. 2026 (rulesV2), tedy i v hádance dne 22. 12. a v archivu. Znalost pro nápovědy (jen kola s plánem
// nápověd): město jako u města z nabídky (stát, město a kruh 2 × CITY_KM kolem místa, střed města hráč zná, hra ne), část státu
// skryje nápovědu s jejím jménem.
// Napsané město jiného místa (pole c u jiných míst) vzdálenost nedává: pole c nese i části států a ostrovy (Kalifornie, Yorkshire,
// Athos), většinou u jediného místa, takže nejde poznat, kde město leží, a stejné jméno mají různá města (Richmond, León).
// Popis: docs/sovicka/80-hadej-kde-napovedy.md. Testy: tests/hadej-kde-psany.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./hadej.js') : root.MudrlantHadej,
        isNode ? require('./hadej-kde-napovedy.js') : root.MudrlantHadejKdeNapovedy);
    if (isNode) module.exports = api;
    else root.MudrlantHadejKdePsany = api;
})(typeof self !== 'undefined' ? self : this, (core, H, Napovedy) => {
    'use strict';

    const ARTICLES = new Set(['a', 'o', 'la', 'le', 'les', 'l', 'el', 'il', 'lo', 'los', 'las', 'al', 'the', 'der', 'die', 'das', 'den']);
    // Klíč jména: bez diakritiky, velikosti písmen a členu na začátku (A Coruña, La Coruña i Coruña dají „coruna“)
    const placeKey = (text) => {
        const words = core.normalizeAnswer(text).split(' ').filter(Boolean);
        while (words.length > 1 && ARTICLES.has(words[0])) words.shift();
        return words.join(' ');
    };
    const sameName = (text, name) => {
        const a = placeKey(text), b = placeKey(name);
        if (a.length < 3 || b.length < 3) return false;
        if (a === b) return true;
        const shorter = Math.min(a.length, b.length);
        const most = shorter >= 8 ? 2 : shorter >= 4 ? 1 : 0;
        return most > 0 && H.editDistance(a, b, most) <= most;
    };
    // Jméno části státu nebo státu (v poli c u některých míst): jméno z pole rg, stát z dat nebo typické slovo
    const REGION_WORDS = /(^| )(kraj|oblast|okruh|zupa|kanton|provincie|prefektura|obcina|opstina|republika|vojvodstvi|county|region)( |$)|shire$/;
    const regionCache = new WeakMap();
    const regionNames = (data) => {
        if (!regionCache.has(data)) {
            const names = new Set();
            for (const item of data.items) {
                if (item.rg) names.add(placeKey(item.rg));
                if (item.k === 'stat') names.add(placeKey(item.n));
            }
            regionCache.set(data, names);
        }
        return regionCache.get(data);
    };
    const regionLike = (name, data) => regionNames(data).has(placeKey(name)) || REGION_WORDS.test(placeKey(name));

    // Město hledaného místa: město z dat (cityQ), jinak pole c
    const cityName = (secret, data) => {
        const city = secret.cityQ && data && data.byQ.get(secret.cityQ);
        return city ? { name: city.n, known: true } : secret.c ? { name: String(secret.c), known: false } : null;
    };
    // Tip z nabídky na místo se jménem části státu, ve které hledané místo leží (ostrov Sicílie u Etny, od 26. 12. 2026): přesně
    // stejné jméno a stejný stát (kanadský ostrov Victoria není australský stát Victoria)
    // Části státu, ve kterých místo leží: pole rg a od 26. 12. 2026 i ob (všechny nadřazené celky z Wikidat, jejichž jméno hra zná:
    // Florencie v Toskánsku, Londýn v Anglii, revize 24. 12. 2026: na napsané Toskánsko hra u Florencie tvrdila „Tady nejsem.“)
    const regionsOf = (item) => [item && item.rg, ...(item && Array.isArray(item.ob) ? item.ob : [])].filter(Boolean);
    const regionItem = (secret, item) => Boolean(secret && item && item.q !== secret.q && item.k !== 'stat' && secret.co && item.co === secret.co)
        && regionsOf(secret).some(name => placeKey(item.n) === placeKey(name));
    // Zná hra napsané jméno (od 26. 12. 2026, přání uživatele 24. 12. 2026: neznámé místo nestojí tip)? Místa z nabídky řeší našeptávač,
    // tady jména oblastí a měst z polí rg a c všech míst: napsané Toskánsko je tip i tehdy, když místo leží jinde (jinak by hra
    // zadarmo prozradila, kde místo neleží). Shoda jako u typedFeedback, i s překlepem.
    const areaCache = new WeakMap();
    const areaNames = (data) => {
        if (!areaCache.has(data)) areaCache.set(data, [...new Map(data.items.flatMap(item => [item.c, item.rg]).filter(Boolean).map(name => [placeKey(name), name])).values()]);
        return areaCache.get(data);
    };
    const knownArea = (text, data) => Boolean(data) && areaNames(data).some(name => sameName(text, name));
    // Části států podle hrané země: kód státu → jména z polí rg a ob
    const stateCache = new WeakMap();
    const stateRegions = (data) => {
        if (!stateCache.has(data)) {
            const map = new Map();
            for (const item of data.items) if (item.co) for (const name of regionsOf(item)) map.set(item.co, [...new Set([...(map.get(item.co) || []), name])]);
            stateCache.set(data, map);
        }
        return stateCache.get(data);
    };
    // Vyhodnocení napsaného tipu: { inside: 'mesto' } (město místa), { inside: 'oblast', kraj } (část státu), { inside: 'misto' } (část
    // hledaného státu), nebo null
    const typedFeedback = (secret, text, data) => {
        const v4 = Boolean(data && data.v4);
        if (!secret || !text || (!v4 && (secret.k === 'stat' || secret.k === 'mesto'))) return null;
        // Část hledaného státu (od 26. 12. 2026): leží v něm
        if (secret.k === 'stat') return stateRegions(data).get(secret.q)?.some(name => sameName(text, name)) ? { inside: 'misto' } : null;
        const city = secret.k === 'mesto' ? null : cityName(secret, data);
        if (city && sameName(text, city.name)) {
            if (city.known || !regionLike(city.name, data)) return { inside: 'mesto' };
            return { inside: 'oblast', kraj: Boolean(secret.rg && sameName(city.name, secret.rg)) };
        }
        if (secret.rg && sameName(text, secret.rg)) return { inside: 'oblast', kraj: true };
        return regionsOf(secret).some(name => sameName(text, name)) ? { inside: 'oblast', kraj: false } : null;
    };
    // Co tip prozradil pro nápovědy: město (stát, město a kruh kolem místa), část státu (jen její jméno)
    const typedKnowledge = (secret, fb, data, cityKm) => {
        if (!fb) return {};
        if (fb.inside === 'mesto') {
            const state = secret.co && data.byQ.get(secret.co);
            const base = state ? Napovedy.stateKnowledge(secret, state) : {};
            const circle = Napovedy.circle(secret, 2 * cityKm);
            const both = (axis) => { const set = base[axis] ? Napovedy.intersect(base[axis], circle[axis]) : []; return set.length ? set : circle[axis]; };
            return { ...base, lat: both('lat'), lon: both('lon'), city: true };
        }
        return fb.kraj ? { kraj: true } : {};
    };

    return { ARTICLES, placeKey, sameName, regionLike, cityName, regionItem, knownArea, typedFeedback, typedKnowledge };
});
