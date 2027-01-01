// Hádej, kde jsem: pravidla a opravená data od hádanky 26. 12. 2026 (ve volné hře hned, RULES_V4_FROM, revize hratelnosti
// 24. 12. 2026). Hádanky dne do 25. 12. 2026, jejich archiv a uložené hry mají data, nápovědy i vyhodnocení jako dřív.
// Data v data/hadej-kde.json (scripts/build-hadej-kde-v4.mjs): items beze změny (podle nich se vybírá hádanka dne), k nim
//   - jmena { q: [jiná jména] } pro našeptávač (hadej-kde-jmena.js, platí všude),
//   - opravy { q: { pole: hodnota, null = pole pryč } } a navic [místa jen pro tipování, t: 0], obojí jen v pohledu od 26. 12. 2026.
// Opravy: světadíl (ct), druh (ty), rok nebo století vzniku (y, ys), rozloha (a), státy u místa na hranici (st) a celek (in).
// Texty nápověd, které se od staršího znění liší: rozloha pod 1 km² v hektarech, vznik ve století, město, ve kterém stavba stojí,
// hranice států a písmeno jména, když první slovo jen opakuje druh (Kostel, Zámek, Vila).
// Popis: docs/sovicka/111-hadej-kde-revize.md. Testy: tests/hadej-kde-opravy.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./hadej.js') : root.MudrlantHadej,
        isNode ? require('./hadej-kde-napovedy.js') : root.MudrlantHadejKdeNapovedy, isNode ? require('./hadej-kde-jmena.js') : root.MudrlantHadejKdeJmena);
    if (isNode) module.exports = api;
    else root.MudrlantHadejKdeOpravy = api;
})(typeof self !== 'undefined' ? self : this, (core, H, Napovedy, Jmena) => {
    'use strict';
    const RULES_V4_FROM = '2026-12-26';
    const NBSP = '\u00a0';
    // Nová pravidla: volná hra vždy, hádanka dne (i v archivu) podle svého dne
    const rulesV4 = (round) => Boolean(round) && (round.mode !== 'daily' || String(round.day) >= RULES_V4_FROM);

    // Řádky dat s opravami a místy navíc (items zůstanou beze změny)
    const rowsOf = (raw) => {
        const fixes = raw && raw.opravy && typeof raw.opravy === 'object' ? raw.opravy : {};
        const items = (raw && Array.isArray(raw.items) ? raw.items : []).map(row => {
            const fix = row && fixes[row.q];
            if (!fix) return row;
            const next = { ...row, ...fix };
            for (const key of Object.keys(fix)) if (fix[key] === null) delete next[key];
            return next;
        });
        const known = new Set(items.map(row => row && row.q));
        const extra = (raw && Array.isArray(raw.navic) ? raw.navic : []).filter(row => row && !known.has(row.q)).map(row => ({ ...row, t: 0, extra: true }));
        return [...items, ...extra];
    };

    // --- Místa na hranici států (st: kódy států) ---
    const bordersOf = (item) => (item && Array.isArray(item.st) ? item.st : []);
    const stateRows = (item, data) => bordersOf(item).map(q => data.byQ.get(q)).filter(Boolean);
    const joinAnd = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} a ${names[names.length - 1]}`);
    // Popisek států: v nabídce tipů nejvýš dva jménem (úzký řádek), na pohlednici všechny
    const stateNames = (item, data, all = false) => {
        const names = stateRows(item, data).map(state => state.n);
        return !names.length ? '' : names.length > 2 && !all ? H.plural(names.length, 'stát', 'státy', 'států') : joinAnd(names);
    };
    // Co prozradí tip na jeden ze států u místa na hranici: obdélník státu s okrajem BORDER_PAD a světadíl, když je jen jeden
    const BORDER_PAD = 1;
    const borderKnowledge = (item, state) => {
        const single = /^[A-Z]{2}$/.test(String(state && state.ct || ''));
        const out = single && state.ct === item.ct ? { continent: true } : {};
        const boxes = state && state.sx && typeof state.sx === 'object' ? Object.values(state.sx).filter(box => Array.isArray(box) && box.length === 4) : [];
        let lat = null, lon = null;
        for (const [s, n, w, e] of boxes) {
            const box = { lat: [[Math.max(-90, s - BORDER_PAD), Math.min(90, n + BORDER_PAD)]], lon: Napovedy.lonSpan(w - BORDER_PAD, e + BORDER_PAD) };
            lat = lat ? Napovedy.union(lat, box.lat) : box.lat;
            lon = lon ? Napovedy.union(lon, box.lon) : box.lon;
        }
        const at = (set, value) => Boolean(set) && set.some(([a, b]) => a <= value && value <= b);
        return at(lat, item.la) && at(lon, item.lo) ? { ...out, lat, lon } : out;
    };
    // Všechny státy (nápověda se státy): průnik a příznak stát
    const allBorders = (item, data) => stateRows(item, data).reduce((known, state) => {
        const next = borderKnowledge(item, state);
        for (const axis of ['lat', 'lon']) if (next[axis]) known[axis] = known[axis] ? Napovedy.intersect(known[axis], next[axis]) : next[axis];
        if (next.continent) known.continent = true;
        return known;
    }, { state: true });

    // Stejně pojmenované místo, které leží v hledaném nebo hledané v něm (stát a ostrov Irsko, město a stát Guatemala)
    const partIn = (inner, outer) => (outer.k === 'stat' && inner.co === outer.q) || inner.cityQ === outer.q || (Array.isArray(inner.in) && inner.in.includes(outer.q));
    const sameNamed = (secret, guess) => Boolean(secret && guess) && Jmena.keyOf(secret.n) === Jmena.keyOf(guess.n) && (partIn(secret, guess) || partIn(guess, secret));

    // --- Údaje ---
    const decimal = (value) => String(Math.round(value * 10) / 10).replace('.', ',');
    // Rozloha pod 1 km² v hektarech (dřív „asi 0 km²“), pod hektar se neuvádí, do 10 km² na desetinu
    const HA_MIN = 0.01;
    const hectares = (a) => { const ha = a * 100; return ha >= 10 ? Math.round(ha) : Math.round(ha * 10) / 10; };
    const areaText = (a, large) => {
        if (!(a >= HA_MIN)) return '';
        if (a < 1) {
            const ha = hectares(a);
            return Number.isInteger(ha) ? H.plural(ha, 'hektar', 'hektary', 'hektarů') : `${decimal(ha)}${NBSP}hektaru`;
        }
        return a < 10 ? `${decimal(a)}${NBSP}km²` : large(a);
    };
    const areaShort = (a, large) => (!(a >= HA_MIN) ? '' : a < 1 ? `${decimal(hectares(a))}${NBSP}ha` : a < 10 ? `${decimal(a)}${NBSP}km²` : large(a));
    // Století vzniku (ys): záporné před naším letopočtem
    const centuryText = (ys) => `${Math.abs(ys)}. století${ys < 0 ? ' před naším letopočtem' : ''}`;
    const centuryShort = (ys) => `${Math.abs(ys)}.${NBSP}století${ys < 0 ? `${NBSP}př.${NBSP}n.${NBSP}l.` : ''}`;

    // --- Písmeno jména ---
    // První slovo jména, které jen opakuje druh (Kostel, Zámek, Vila, Jezero), a svatý hráči nic neřekne: písmeno dalšího slova
    const SMALL_WORDS = new Set(['v', 've', 'na', 'nad', 'pod', 'u', 'a', 'z', 'ze', 'do', 'k', 'ke', 'di', 'de', 'del', 'della', 'la', 'le', 'il', 'el', 'the', 'of', 'dr', 'krale', 'cisare', 'panny', 'sv']);
    const ORDER = ['První', 'Druhé', 'Třetí', 'Čtvrté', 'Páté'];
    const firstOf = (word) => (/^ch/i.test(word) ? 'Ch' : word.charAt(0).toLocaleUpperCase('cs'));
    const nameWords = (name) => String(name || '').replace(/\([^)]*\)/g, ' ').trim().split(/\s+/).filter(Boolean);
    const isKindWord = (word, item) => { const [key] = Jmena.words(word); return Boolean(key && Jmena.KIND_WORDS[key] && Jmena.KIND_WORDS[key](item)); };
    const letterHint = (item, plain) => {
        const parts = nameWords(item.n);
        if (parts.length < 2 || !isKindWord(parts[0], item)) return plain(item);
        const index = parts.findIndex((part, k) => k > 0 && /^\p{L}/u.test(part) && !isKindWord(part, item) && !SMALL_WORDS.has(Jmena.words(part)[0]));
        if (index < 0 || index >= ORDER.length) return plain(item);
        return `${ORDER[index]} slovo mého jména začíná na ${firstOf(parts[index])}.`;
    };
    // Poslední písmeno, když jméno končí slovem druhu (Karlův most, Ženevské jezero), nic nepřidá
    const endsWithKind = (item) => { const parts = nameWords(item.n); return parts.length > 1 && isKindWord(parts[parts.length - 1], item); };

    return {
        RULES_V4_FROM, rulesV4, rowsOf, bordersOf, stateRows, stateNames, joinAnd, borderKnowledge, allBorders, sameNamed, areaText, areaShort,
        centuryText, centuryShort, letterHint, endsWithKind
    };
});
