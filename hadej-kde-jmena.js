// Hádej, kde jsem: jiná jména míst v našeptávači a u napsaného tipu (revize 24. 12. 2026, platí všude, i v hádankách starších dnů:
// jen víc uzná, zápis hry nese kód místa, takže přehrání uložených her se nemění).
// Jedno místo má víc klíčů: jméno z dat a jména z pole jmena v data/hadej-kde.json (Himeji u Himedži, USA u Spojených států,
// Svatopetrská bazilika), vždy bez diakritiky a velikosti písmen, svatý, svatá, svatého a „sv.“ jako jedno slovo, „n.“ jako nad.
//   - Přesná shoda klíče s jediným místem = to místo. Stejný klíč u víc míst = nabídka na výběr (resolve vrátí null).
//   - Slovo druhu navíc („hrad Karlštejn“, „jezero Balaton“): shoda bez něj, ale jen u míst toho druhu („jezero Čad“ není stát Čad).
//   - Slovo druhu chybí („Konopiště“, „Wembley“): jen když jméno v datech druhem začíná a dál jde vlastní jméno s velkým písmenem.
// Oblasti (Skotsko, Toskánsko), řeky a pohoří mezi jména nepatří: napsaná oblast dá kartu „Jsem v této oblasti.“
// (hadej-kde-psany.js), a tu by nabídka zakryla. Seznam jmen: scripts/lib/hadej-kde-v4-data.json.
// Popis: docs/sovicka/111-hadej-kde-revize.md. Testy: tests/hadej-kde-jmena.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./hadej.js') : root.MudrlantHadej);
    if (isNode) module.exports = api;
    else root.MudrlantHadejKdeJmena = api;
})(typeof self !== 'undefined' ? self : this, (core, H) => {
    'use strict';
    const SAINT_FORMS = ['svaty', 'svata', 'svate', 'svateho', 'svatemu', 'svatem', 'svatou', 'svatych', 'svatym', 'svatymi', 'svati'];
    const SAINT = new Set(['sv', ...SAINT_FORMS]);
    // Klíč jména: normalizovaná slova, svatý jako „sv“, „n“ uvnitř jména jako „nad“ (Ústí n. L. zůstává bez pádu řeky)
    const words = (text) => core.normalizeAnswer(text).split(' ').filter(Boolean)
        .map((word, index, all) => (SAINT.has(word) ? 'sv' : word === 'n' && index > 0 && index < all.length - 1 ? 'nad' : word));
    const keyOf = (text) => words(text).join(' ');

    // Slova druhu a místa, ke kterým smí patřit (k = druh místa, ty = druh stavby nebo přírodního místa)
    const has = (...parts) => (entry) => entry.k === 'stavba' && parts.some(part => String(entry.ty || '').includes(part));
    const kind = (...ks) => (entry) => ks.includes(entry.k);
    const either = (...tests) => (entry) => tests.some(test => test(entry));
    const castle = has('hrad', 'zámek', 'palác', 'pevnost', 'zřícenina', 'letohrádek', 'opevnění');
    const church = has('kostel', 'katedrál', 'bazilik', 'chrám', 'kaple', 'klášter', 'rotunda', 'mešit', 'svatyn', 'baptist');
    const KIND_WORDS = {
        mesto: kind('mesto'), obec: kind('mesto'), vesnice: kind('mesto'), stat: kind('stat'), zeme: kind('stat'), republika: kind('stat'),
        ostrov: kind('ostrov'), ostrovy: kind('ostrov'), souostrovi: kind('ostrov'), jezero: kind('jezero'), pleso: kind('jezero'), rybnik: kind('jezero'),
        prehrada: either(kind('jezero'), has('přehrada')), nadrz: either(kind('jezero'), has('přehrada')),
        hora: kind('hora'), vrch: kind('hora'), kopec: kind('hora'), sopka: kind('hora'), stit: kind('hora'), mount: kind('hora'),
        hrad: castle, zamek: castle, palac: castle, pevnost: castle, zricenina: castle, letohradek: castle, vila: has('vila'),
        kostel: church, katedrala: church, bazilika: church, chram: church, dom: church, kaple: church, klaster: church, mesita: church,
        synagoga: has('synagog'), most: has('most'), viadukt: has('most'), vez: has('věž', 'zvonice', 'rozhledna', 'minaret', 'pevnost'), rozhledna: has('věž', 'rozhledna'),
        stadion: has('stadion', 'aréna'), arena: has('stadion', 'aréna', 'amfiteátr'), divadlo: has('divadlo', 'operní', 'koncertní', 'amfiteátr'), opera: has('operní', 'divadlo'),
        mrakodrap: has('mrakodrap', 'kancelářská'), hotel: has('hotel', 'mrakodrap'), muzeum: has('muzeum', 'galerie', 'palác'), radnice: has('radnice'),
        nadrazi: has('nádraží'), letiste: has('letiště'), namesti: has('náměstí'), brana: has('brána', 'věž'), pyramida: has('pyramid'), hrobka: has('hrobka', 'mauzoleum'),
        vodopad: kind('priroda'), vodopady: kind('priroda'), jeskyne: kind('priroda'), propast: kind('priroda'), kanon: kind('priroda'), skala: kind('priroda'), skaly: kind('priroda')
    };
    // Klíč bez slov druhu, která k místu patří (celý klíč ze slov druhu zůstane)
    const stripFor = (list, entry) => {
        const rest = list.filter(word => !(KIND_WORDS[word] && KIND_WORDS[word](entry)));
        return rest.length ? rest : list;
    };
    // Jméno z dat začíná slovem druhu a pokračuje vlastním jménem s velkým písmenem (Zámek Konopiště, Stadion Wembley)
    const barePart = (entry) => {
        const parts = String(entry.n || '').replace(/\([^)]*\)/g, ' ').trim().split(/\s+/);
        const first = core.normalizeAnswer(parts[0] || '');
        if (parts.length < 2 || !KIND_WORDS[first] || !KIND_WORDS[first](entry) || !/^\p{Lu}/u.test(parts[1])) return '';
        const key = keyOf(parts.slice(1).join(' '));
        return key.length >= 3 && !key.startsWith('sv ') ? key : '';
    };

    // Rejstřík nad položkami našeptávače: entries (H.buildIndex) a jména { q: [jména] }. Vrátí stejné pole, jen s vlastním hledáním.
    // Jméno se znakem ~ na začátku patří jen do nabídky (Frankfurt, Newcastle: jmenuje se tak i začíná víc míst). areas = jména
    // oblastí a měst, která hra jako místa nemá: přesně napsané není překlep jiného místa. regions = části států, které se dají tipnout
    // i tehdy, když na ně jméno jiného místa začíná (Colorado a Colorado Springs, od pravidel 26. 12. 2026).
    const attach = (index, jmena = {}, areas = [], regions = []) => {
        const known = new Set(areas.map(keyOf));
        const regionKeys = new Set(regions.map(keyOf));
        const rows = index.map(entry => {
            const variants = [];
            const add = (raw, alias) => {
                const loose = raw.startsWith('~');
                const list = words(loose ? raw.slice(1) : raw);
                const key = list.join(' ');
                if (key && !variants.some(v => v.key === key)) variants.push({ key, words: list, alias, loose });
            };
            add(entry.n, 0);
            for (const text of Array.isArray(jmena[entry.q]) ? jmena[entry.q] : []) add(text, 1);
            for (const variant of variants) variant.bare = stripFor(variant.words, entry).join(' ');
            return { entry, variants, bare: barePart(entry) };
        });
        const exact = new Map();
        const bare = new Map();
        const menu = new Map(); // jména jen do nabídky
        const push = (map, key, row) => { if (key) map.set(key, [...(map.get(key) || []).filter(other => other !== row), row]); };
        for (const row of rows) {
            for (const variant of row.variants) push(variant.loose ? menu : exact, variant.key, row);
            push(bare, row.bare, row);
        }
        // Slova druhu v dotazu a zbytek bez nich
        const splitQuery = (list) => {
            const kinds = list.filter(word => KIND_WORDS[word]);
            return { kinds, rest: list.filter(word => !KIND_WORDS[word]) };
        };
        const fits = (row, kinds) => kinds.every(word => KIND_WORDS[word](row.entry));
        const matches = (text) => {
            const list = words(text);
            const key = list.join(' ');
            if (!key) return [];
            const same = exact.get(key) || [];
            // Jméno jen do nabídky (i když se tak jiné místo přímo jmenuje: Modrá mešita v Jerevanu a Istanbulu), část státu nebo
            // město mimo hru: rozhodne hráč z nabídky
            if (menu.has(key)) return [...same, ...menu.get(key).filter(row => !same.includes(row))];
            if (same.length || known.has(key)) return same;
            const { kinds, rest } = splitQuery(list);
            if (kinds.length && rest.length) {
                const short = rest.join(' ');
                return rows.filter(row => fits(row, kinds) && (row.bare === short || row.variants.some(v => !v.loose && (v.key === short || v.bare === short))));
            }
            return bare.get(key) || [];
        };
        const resolve = (text) => { const found = matches(text); return found.length === 1 && !menu.has(keyOf(text)) ? found[0].entry : null; };

        const scoreOf = (query, variant) => (variant.key === query ? 0 : variant.key.startsWith(query) ? 1 : variant.words.some(part => part.startsWith(query)) ? 2
            : query.length >= 3 && variant.key.includes(query) ? 3 : -1);
        // Nejlepší shoda místa: jméno z dat před jiným jménem, shoda bez slova druhu až po obou
        const best = (query, row, kinds, short) => {
            let score = -1;
            const take = (value) => { if (score < 0 || value < score) score = value; };
            for (const variant of row.variants) {
                const own = scoreOf(query, variant);
                if (own >= 0) take(own + (variant.alias ? 0.25 : 0));
                if (!kinds.length || !short || !fits(row, kinds)) continue;
                const less = scoreOf(short, variant);
                if (less >= 0 && less < 3) take(less + 0.5);
            }
            return score;
        };
        const suggest = (text, limit = 6, skip = new Set()) => {
            const list = words(text);
            const query = list.join(' ');
            if (!query) return [];
            const { kinds, rest } = splitQuery(list);
            const short = rest.join(' ');
            // Rozepsaný svatý na konci („kostel svat“) hledá i jako „sv“
            const last = list[list.length - 1];
            const saint = last.length >= 3 && last !== 'sv' && SAINT_FORMS.some(form => form.startsWith(last)) ? [...list.slice(0, -1), 'sv'].join(' ') : '';
            const scored = [];
            for (const row of rows) {
                if (skip.has(row.entry.q)) continue;
                const own = best(query, row, kinds, short);
                const holy = saint ? best(saint, row, [], '') : -1;
                const score = own < 0 ? holy : holy < 0 ? own : Math.min(own, holy);
                if (score >= 0) scored.push({ entry: row.entry, score });
            }
            // Překlep (nic jiného nesedí) jako v H.suggest, i proti jiným jménům a bez slova druhu
            const typo = (value, usable) => {
                if (value.length < 4) return;
                const most = value.length >= 8 ? 2 : 1;
                for (const row of rows) {
                    if (skip.has(row.entry.q) || !usable(row)) continue;
                    let near = most + 1;
                    for (const { key } of row.variants) near = Math.min(near, H.editDistance(value, key, most), H.editDistance(value, key.slice(0, value.length), most));
                    if (near <= most) scored.push({ entry: row.entry, score: 4 + near });
                }
            };
            if (!scored.length && !known.has(query)) typo(query, () => true);
            if (!scored.length && kinds.length) typo(short, row => fits(row, kinds));
            scored.sort((a, b) => a.score - b.score || (a.entry.rank || 0) - (b.entry.rank || 0) || a.entry.n.length - b.entry.n.length || a.entry.n.localeCompare(b.entry.n, 'cs'));
            return scored.slice(0, limit).map(item => item.entry);
        };
        // Přesně napsaná část státu (Colorado, Wales), která není místem hry: tip na oblast, ne jen nabídka míst na stejné písmeno
        const area = (text) => { const key = keyOf(text); return regionKeys.has(key) && !exact.has(key) && !menu.has(key); };
        index.jmena = { suggest, resolve, area, matches: (text) => matches(text).map(row => row.entry) };
        return index;
    };
    return { KIND_WORDS, words, keyOf, barePart, attach };
});
