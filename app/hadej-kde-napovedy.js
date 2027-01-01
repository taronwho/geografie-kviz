// Hádej, kde jsem: nápovědy od hádanky 23. 12. 2026 (ve volné hře hned, HINTS_V3_FROM v hadej-kde.js, přání hráče 22. 12. 2026:
// víc druhů nápověd, od obecných ke konkrétním, pořadí logické, ale ne pokaždé stejné, a nápovědy podle toho, co hráč už ví).
// Plán kola: z kandidátů (jen pravdivé údaje spočítané z dat) se vybere nejvýš MAX_HINTS nápověd po stupních 0 až 5 a v každém
// stupni se zamíchají podle semínka kola (hra dne má semínko stejné pro všechny, takže i pořadí). Stupně: 0 druh, 1 polokoule,
// pásmo, strana od Prahy, velikost a moře u států, 2 vzdálenost od Prahy a rovnoběžky, 3 kontinent a pak část kontinentu,
// písmeno státu, Evropská unie a soused Česka, 4 stát, město, část státu, hlavní město, jazyk a soused státu, 5 jméno (první
// písmeno, počet slov nebo písmen, poslední písmeno). Čísla z dat jsou ve stupni 1 nebo 2 a 3 nebo 4.
// Znalost hráče: zeměpisná šířka a délka jako množiny úseků a příznaky (stát, kontinent, část kontinentu, město, celek). Nápověda
// nese, co prozradí (learn) a kdy je zbytečná (skip, nebo všechny její údaje o poloze už plynou ze znalosti). Plán sám je bez
// zbytečných nápověd, při hře (revealOf v hadej-kde.js) se k znalosti přidá i to, co prozradily tipy, a zbytečné nápovědy se
// přeskočí natrvalo. Údaje o poloze se vypíšou jen ty, které hráč ještě neví (po tipu na Brazílii zůstane jen jižní polokoule).
// Popis: docs/sovicka/80-hadej-kde-napovedy.md (prahy, švy kontinentů, karta tipu, data). Testy: tests/hadej-kde-napovedy.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, isNode ? require('./hadej.js') : root.MudrlantHadej);
    if (isNode) module.exports = api;
    else root.MudrlantHadejKdeNapovedy = api;
})(typeof self !== 'undefined' ? self : this, (core, H) => {
    'use strict';

    const MAX_HINTS = 13;
    const PRAGUE = { la: 50.088, lo: 14.421 };
    const CZECHIA = 'Q213';
    const CZECHIA_AREA = 78871;
    // Od 26. 12. 2026: do téhle vzdálenosti od Prahy (jak ji nápověda ukáže) je to jistě Evropa a jistě Česko, první písmeno státu
    // do LETTER_KM nic nepřidá
    const SURE_EUROPE_KM = 1300;
    const SURE_CZECHIA_KM = 80;
    const LETTER_KM = 300;
    // Volitelné nápovědy podle skupin stupňů (1 a 2 spolu), nevyužité místo se převede do další skupiny. Povinné: druh, první
    // číslo, vzdálenost od Prahy, kontinent, stát, první písmeno jména. Celkem nejvýš 6 + 7 = 13.
    const GROUPS = [{ stages: [1, 2], quota: 3 }, { stages: [3], quota: 2 }, { stages: [4], quota: 1 }, { stages: [5], quota: 1 }];
    const TROPIC = 23.44;
    const POLAR = 66.56;
    // Část kontinentu podle státu (jen místa na stejném kontinentu jako záznam; Evropa jen do EUROPE_PART_KM od hlavního města
    // státu, takže Azory nebo Špicberky část nedostanou)
    const PARTS = [
        ['EU', 've střední Evropě', ['Česko', 'Slovensko', 'Polsko', 'Maďarsko', 'Německo', 'Rakousko', 'Švýcarsko', 'Lichtenštejnsko']],
        ['EU', 'v západní Evropě', ['Francie', 'Belgie', 'Nizozemsko', 'Lucembursko', 'Monako', 'Spojené království', 'Irsko']],
        ['EU', 'v severní Evropě', ['Dánsko', 'Norsko', 'Švédsko', 'Finsko', 'Island']],
        ['EU', 'v jižní Evropě', ['Španělsko', 'Portugalsko', 'Andorra', 'Itálie', 'San Marino', 'Vatikán', 'Malta']],
        ['EU', 'v jihovýchodní Evropě', ['Bosna a Hercegovina', 'Srbsko', 'Černá Hora', 'Kosovo', 'Severní Makedonie', 'Albánie', 'Bulharsko']],
        ['EU', 've východní Evropě', ['Ukrajina', 'Bělorusko', 'Moldavsko', 'Rusko']],
        ['AS', 'v severní Asii', ['Rusko']],
        ['AS', 've východní Asii', ['Čína', 'Japonsko', 'Jižní Korea', 'Severní Korea', 'Mongolsko', 'Tchaj-wan']],
        ['AS', 'v jihovýchodní Asii', ['Vietnam', 'Laos', 'Kambodža', 'Thajsko', 'Myanmar', 'Malajsie', 'Singapur', 'Indonésie', 'Filipíny', 'Brunej']],
        ['AS', 'v jižní Asii', ['Indie', 'Pákistán', 'Bangladéš', 'Srí Lanka', 'Nepál', 'Bhútán', 'Maledivy']],
        ['AS', 've střední Asii', ['Kazachstán', 'Uzbekistán', 'Turkmenistán', 'Kyrgyzstán', 'Tádžikistán']],
        ['AS', 'v jihozápadní Asii', ['Saúdská Arábie', 'Jemen', 'Omán', 'Spojené arabské emiráty', 'Katar', 'Bahrajn', 'Kuvajt', 'Irák', 'Izrael', 'Jordánsko', 'Libanon', 'Sýrie', 'Stát Palestina']],
        ['AF', 'v severní Africe', ['Egypt', 'Libye', 'Tunisko', 'Alžírsko', 'Maroko']],
        ['AF', 'v západní Africe', ['Senegal', 'Gambie', 'Guinea-Bissau', 'Guinea', 'Sierra Leone', 'Libérie', 'Pobřeží slonoviny', 'Ghana', 'Togo', 'Benin', 'Nigérie', 'Burkina Faso', 'Mali', 'Niger', 'Kapverdy']],
        ['AF', 've střední Africe', ['Středoafrická republika', 'Gabon', 'Konžská republika', 'Konžská demokratická republika', 'Rovníková Guinea', 'Svatý Tomáš a Princův ostrov']],
        ['AF', 've východní Africe', ['Etiopie', 'Eritrea', 'Džibutsko', 'Somálsko', 'Keňa', 'Uganda', 'Tanzanie', 'Rwanda', 'Burundi']],
        ['AF', 'v jižní Africe', ['Jihoafrická republika', 'Lesotho', 'Svazijsko', 'Botswana', 'Namibie']],
        ['NA', 've Střední Americe', ['Guatemala', 'Belize', 'Honduras', 'Salvador', 'Nikaragua', 'Kostarika', 'Panama']],
        ['NA', 'v Karibiku', ['Kuba', 'Jamajka', 'Haiti', 'Dominikánská republika', 'Bahamy', 'Barbados', 'Trinidad a Tobago', 'Grenada', 'Svatá Lucie', 'Svatý Vincenc a Grenadiny', 'Antigua a Barbuda', 'Dominika', 'Svatý Kryštof a Nevis']],
        ['OC', 'v Melanésii', ['Papua Nová Guinea', 'Šalomounovy ostrovy', 'Vanuatu', 'Fidži']],
        ['OC', 'v Polynésii', ['Samoa', 'Tonga', 'Tuvalu']],
        ['OC', 'v Mikronésii', ['Palau', 'Marshallovy ostrovy', 'Nauru', 'Mikronésie']]
    ];
    // Velké státy jen zčásti: západ Číny (Sin-ťiang, Tibet) a východ Indie (Andamany) do části kontinentu nepatří
    const PART_BOUNDS = { 'Čína': { minLon: 100 }, 'Indie': { maxLon: 90 } };
    const EUROPE_PART_KM = 1000;
    const partOfState = new Map();
    for (const [ct, text, states] of PARTS) for (const name of states) partOfState.set(`${ct}|${name}`, text);

    // Švy kontinentů (hranice na souši a úzká moře): u tipu blízko švu se kontinent z blízkosti neodvodí, protože místa v Turecku,
    // Gruzii nebo na Uralu jsou v datech často jen v našeptávači bez kontinentu. Lomené čáry [šířka, délka], zhuštěné po 100 km.
    const CONTINENT_SEAMS = [
        // Evropa a Asie: Egejské moře a turecké úžiny, turecké pobřeží Černého moře, Kavkaz a Kumo-manyčská sníženina,
        // Kaspické moře, řeka Ural a pohoří Ural
        [[35.2, 28], [36.7, 27.3], [38.5, 26.3], [40, 26.2], [40.4, 26.7], [41, 29], [41.2, 29.1], [41.3, 31.5], [41.9, 34], [41.3, 36.5], [41, 39.5], [41.5, 41.5]],
        [[43, 40], [42.7, 43.5], [41.8, 46.5], [41.5, 48.5]], [[46, 38.5], [45.5, 42.5], [45, 47], [47, 51.9]], [[47, 51.9], [45, 50], [43, 49], [41.5, 48.5]],
        [[47, 51.9], [49.5, 51.5], [51.5, 55], [51.7, 57.5], [54, 59], [56.5, 59.5], [59, 59.5], [61.5, 59.5], [64, 59.8], [66.5, 63.5], [68.5, 66], [70.5, 57]],
        // Evropa a Afrika: Gibraltar, Ceuta a Melilla, Sicílie, Malta a Tunisko, Kréta a Libye, Kanárské ostrovy a Madeira
        [[36, -5.6], [35.3, -2.9]], [[36.8, 10.2], [35.5, 12.6], [35.9, 14.4]], [[33.5, 23]], [[28.5, -15.5], [32.7, -16.9]],
        // Afrika a Asie: Suezská šíje, Sinaj a Gaza, Rudé moře, Adenský záliv
        [[31.3, 32.3], [29.9, 32.5], [28, 34.4], [29.5, 34.9], [31.3, 34.2]], [[27, 34.5], [24, 36.5], [21, 38.5], [18, 40], [15, 41.8], [12.6, 43.3], [11.8, 45], [12, 50], [12.5, 54]],
        // Severní a Jižní Amerika: Panamská šíje, Trinidad, Grenada a Aruba u Venezuely
        [[8.4, -77.3]], [[10.7, -61.5], [12.1, -61.7]], [[12.4, -69.5]],
        // Asie a Severní Amerika: Beringův průliv a Aleuty
        [[65.8, -169]], [[55, 167], [52.9, 173]],
        // Asie a Oceánie: Nová Guinea a Moluky, Timor a Austrálie, Palau
        [[1, 131], [-2, 130], [-4, 134], [-6, 138], [-8.5, 141]], [[-9, 125.5], [-10.5, 128]], [[7.5, 134.5]],
        // Od 23. 12. 2026 (oblast ze všech tipů, hadej-kde-oblast.js): Jáva a Malé Sundy (data mají Jávu i Flores napůl v Asii
        // a napůl v Oceánii), Makassarský průliv a Celebeské moře, Sulawesi a Halmahera, Yap, Guam a Mariany (Mikronésie
        // bez míst v datech vedle Filipín a Japonska)
        [[-6.8, 105.5], [-7.7, 110.5], [-8.4, 115.7], [-8.8, 118.5], [-8.6, 122], [-8.8, 125]],
        [[-8.4, 115.7], [-5, 117.5], [-2, 118.5], [1.5, 119.5], [4, 118.5], [5.5, 121], [5.5, 125.5]],
        [[-5.5, 119.5], [-2, 121], [1.3, 124.8], [1, 127.8]], [[7.5, 134.5], [9.5, 138.1], [13.4, 144.8], [15.2, 145.8], [20.5, 145.5]]
    ];
    const seamPoints = (lines) => {
        const points = [];
        for (const line of lines) {
            line.forEach(([la, lo], index) => {
                points.push({ la, lo });
                const next = line[index + 1];
                if (!next) return;
                const steps = Math.ceil(core.distanceKm({ la, lo }, { la: next[0], lo: next[1] }) / 100);
                for (let k = 1; k < steps; k++) points.push({ la: la + (next[0] - la) * k / steps, lo: lo + (next[1] - lo) * k / steps });
            });
        }
        return points;
    };
    const SEAM_POINTS = seamPoints(CONTINENT_SEAMS);
    // Od 26. 12. 2026 (opravená data, hadej-kde-opravy.js): Indonésie kromě Nové Guineje leží v Asii, švy přes Jávu a Malé Sundy,
    // Makassarský průliv a Sulawesi proto odpadly (první bod švu)
    const ASIAN_INDONESIA = new Set(['-6.8,105.5', '-8.4,115.7', '-5.5,119.5']);
    const SEAM_POINTS_V4 = seamPoints(CONTINENT_SEAMS.filter(line => !ASIAN_INDONESIA.has(line[0].join(','))));

    // --- Množiny úseků (šířka -90 až 90, délka -180 až 180) ---
    const merge = (set) => {
        const out = [];
        for (const [a, b] of [...set].sort((x, y) => x[0] - y[0])) {
            const last = out[out.length - 1];
            if (last && a <= last[1]) last[1] = Math.max(last[1], b); else out.push([a, b]);
        }
        return out;
    };
    const intersect = (A, B) => {
        const out = [];
        for (const [a1, b1] of A) for (const [a2, b2] of B) { const lo = Math.max(a1, a2), hi = Math.min(b1, b2); if (lo <= hi) out.push([lo, hi]); }
        return merge(out);
    };
    const union = (A, B) => merge([...A, ...B]);
    // A leží celá v B (prázdná A nic neříká)
    const within = (A, B) => A.length > 0 && A.every(([a, b]) => B.some(([c, d]) => c <= a + 1e-9 && b <= d + 1e-9));
    const ALL_LAT = [[-90, 90]];
    const ALL_LON = [[-180, 180]];
    // Úsek délek [západ, východ] i přes 180. poledník (východ za 180 nebo západ před -180)
    const lonSpan = (w, e) => {
        if (!(e - w < 360)) return ALL_LON;
        let a = w, b = e;
        while (a < -180) { a += 360; b += 360; }
        while (a >= 180) { a -= 360; b -= 360; }
        return b > 180 ? merge([[a, 180], [-180, b - 360]]) : [[a, b]];
    };
    const latSpan = (s, n) => [[Math.max(-90, s), Math.min(90, n)]];
    // Kruh kolem bodu (km) jako obdélník: šířka ± km/111, délka podle šířky dál od rovníku; přes pól všechny délky
    const circle = (point, km) => {
        const d = km / 111.2;
        const s = point.la - d, n = point.la + d;
        if (s <= -89 || n >= 89) return { lat: latSpan(s, n), lon: ALL_LON };
        const dl = d / Math.cos(Math.max(Math.abs(s), Math.abs(n)) * Math.PI / 180);
        return { lat: latSpan(s, n), lon: dl >= 180 ? ALL_LON : lonSpan(point.lo - dl, point.lo + dl) };
    };
    const boxSets = ([s, n, w, e]) => ({ lat: latSpan(s, n), lon: lonSpan(w, e) });

    // --- Znalost hráče ---
    // prague: vzdálenost od Prahy plyne z oblasti tipů, kraj: hráč napsal část státu, ve které místo leží (hadej-kde-oblast.js,
    // hadej-kde-psany.js)
    const FLAGS = ['state', 'region', 'continent', 'city', 'whole', 'prague', 'kraj'];
    const emptyKnowledge = () => ({ lat: ALL_LAT, lon: ALL_LON, state: false, region: false, continent: false, city: false, whole: false, prague: false, kraj: false });
    const learn = (known, delta) => {
        if (!delta) return known;
        const next = { ...known };
        if (delta.lat) { const v = intersect(known.lat, delta.lat); if (v.length) next.lat = v; }
        if (delta.lon) { const v = intersect(known.lon, delta.lon); if (v.length) next.lon = v; }
        for (const flag of FLAGS) if (delta[flag]) next[flag] = true;
        return next;
    };
    // Co prozradí, že místo leží ve státě (tip uvnitř státu nebo nápověda se státem): kontinent, když stát leží jen na jednom a je
    // stejný jako u místa (Francie a Paříž ano, Rusko ne, Francie a Réunion ne), a obdélník státu (sx) na tom kontinentu
    const stateKnowledge = (item, state) => {
        if (!state || state.k !== 'stat') return { state: true };
        const single = /^[A-Z]{2}$/.test(String(state.ct || ''));
        const sameCt = single && state.ct === item.ct;
        const boxes = state.sx && typeof state.sx === 'object' ? state.sx : null;
        let lat = null, lon = null;
        if (boxes) {
            const list = sameCt && boxes[item.ct] ? [boxes[item.ct]] : Object.values(boxes);
            for (const box of list.filter(b => Array.isArray(b) && b.length === 4)) {
                const sets = boxSets(box);
                lat = lat ? union(lat, sets.lat) : sets.lat;
                lon = lon ? union(lon, sets.lon) : sets.lon;
            }
        }
        return { state: true, region: single, continent: sameCt, ...(lat ? { lat, lon } : {}) };
    };

    // --- Údaje o poloze místa ---
    // Rezerva podle druhu údaje: bod (město, stavba), obdélník obrysu (bb) a velké místo bez obrysu (jezero, ostrov)
    const PAD = { point: { hemi: 0.3, zone: 1, side: 0.15, band: 0.3 }, box: { hemi: 0.1, zone: 0.5, side: 0.1, band: 0.1 }, big: { hemi: 2, zone: 2.7, side: 2, band: 2 } };
    const extentOf = (item, type) => {
        if (!item || item.k === 'stat' || !Number.isFinite(item.la) || !Number.isFinite(item.lo)) return null;
        if (Array.isArray(item.bb) && item.bb.length === 4) {
            const m = PAD.box[type];
            const [s, n, w, e] = item.bb;
            return { lat: latSpan(s - m, n + m), lon: lonSpan(w - m, e + m) };
        }
        const m = (['jezero', 'ostrov'].includes(item.k) ? PAD.big : PAD.point)[type];
        return { lat: latSpan(item.la - m, item.la + m), lon: lonSpan(item.lo - m, item.lo + m) };
    };
    const NORTH = [[0, 90]], SOUTH = [[-90, 0]], EAST = [[0, 180]], WEST = [[-180, 0]];
    const hemiFacts = (item) => {
        const x = extentOf(item, 'hemi');
        if (!x) return [];
        const facts = [];
        if (within(x.lat, NORTH)) facts.push({ axis: 'lat', set: NORTH, part: 'na severní polokouli' });
        else if (within(x.lat, SOUTH)) facts.push({ axis: 'lat', set: SOUTH, part: 'na jižní polokouli' });
        if (within(x.lon, EAST)) facts.push({ axis: 'lon', set: EAST, part: 'východně od nultého poledníku' });
        else if (within(x.lon, WEST)) facts.push({ axis: 'lon', set: WEST, part: 'západně od nultého poledníku' });
        return facts;
    };
    const ZONES = [
        { set: [[-TROPIC, TROPIC]], part: 'Ležím v tropech, mezi obratníky.' },
        { set: [[-POLAR, -TROPIC], [TROPIC, POLAR]], part: 'Ležím mezi obratníkem a polárním kruhem.' },
        { set: [[-90, -POLAR], [POLAR, 90]], part: 'Ležím za polárním kruhem.' }
    ];
    const zoneFacts = (item) => {
        const x = extentOf(item, 'zone');
        const zone = x && ZONES.find(z => within(x.lat, z.set));
        return zone ? [{ axis: 'lat', set: zone.set, part: zone.part }] : [];
    };
    const sideFacts = (item, pragueNear) => {
        const x = extentOf(item, 'side');
        if (!x || pragueNear) return [];
        const facts = [];
        if (within(x.lat, [[PRAGUE.la, 90]])) facts.push({ axis: 'lat', set: [[PRAGUE.la, 90]], part: 'severněji' });
        else if (within(x.lat, [[-90, PRAGUE.la]])) facts.push({ axis: 'lat', set: [[-90, PRAGUE.la]], part: 'jižněji' });
        // Na východ a na západ jen do 150° od Prahy (dál by „východněji“ na kouli nedávalo smysl)
        const east = lonSpan(PRAGUE.lo, PRAGUE.lo + 150), west = lonSpan(PRAGUE.lo - 150, PRAGUE.lo);
        if (within(x.lon, east)) facts.push({ axis: 'lon', set: east, part: 'východněji' });
        else if (within(x.lon, west)) facts.push({ axis: 'lon', set: west, part: 'západněji' });
        return facts;
    };
    const bandFacts = (item) => {
        const x = extentOf(item, 'band');
        if (!x) return [];
        for (let k = 0; k < 9; k++) {
            const top = k === 8 ? 90 : 10 * k + 10;
            for (const [set, word] of [[[[10 * k, top]], 'severní'], [[[-top, -10 * k]], 'jižní']]) {
                if (!within(x.lat, set)) continue;
                const part = k === 8 ? `Ležím za 80. rovnoběžkou ${word} šířky.` : k === 0 ? `Ležím mezi rovníkem a 10. rovnoběžkou ${word} šířky.`
                    : `Ležím mezi ${10 * k}. a ${top}. rovnoběžkou ${word} šířky.`;
                return [{ axis: 'lat', set, part }];
            }
        }
        return [];
    };
    // Text nápovědy o poloze jen z údajů, které hráč ještě neví
    const RENDER = {
        polokoule: (facts) => `Ležím ${facts.map(f => f.part).join(', ')}.`,
        pasmo: (facts) => facts[0].part,
        rovnobezky: (facts) => facts[0].part,
        strana: (facts) => `Ležím ${facts.map(f => f.part).join(' a ')} než Praha.`
    };
    const render = (hint, known) => {
        if (!hint.facts) return hint.text;
        const left = hint.facts.filter(fact => !within(known[fact.axis], fact.set));
        return left.length && RENDER[hint.id] ? RENDER[hint.id](left) : '';
    };
    const skipped = (hint, known) => (hint.skip || []).some(flag => known[flag]);
    const learnOf = (hint) => {
        if (!hint.facts) return hint.learn || null;
        const delta = {};
        for (const fact of hint.facts) delta[fact.axis] = delta[fact.axis] ? intersect(delta[fact.axis], fact.set) : fact.set;
        return delta;
    };

    // Odhalení nápověd: plán, odhalené nápovědy na začátku (start) a znalosti z tipů v pořadí (deltas, po každé jedna nápověda).
    // Vrátí odhalené texty, jejich id (ids), zbývající smysluplné texty (rest, s postupně rostoucí znalostí) a znalost.
    const reveal = (plan, start, deltas) => {
        let known = emptyKnowledge();
        const open = [];
        const ids = [];
        let next = 0;
        const advance = (count) => {
            let left = count;
            while (left > 0 && next < plan.length) {
                const hint = plan[next++];
                if (skipped(hint, known)) continue;
                const text = render(hint, known);
                if (!text) continue;
                open.push(text);
                ids.push(hint.id);
                known = learn(known, learnOf(hint));
                left--;
            }
        };
        advance(start);
        for (const delta of deltas || []) { known = learn(known, delta); advance(1); }
        let future = known;
        const rest = [];
        for (const hint of plan.slice(next)) {
            if (skipped(hint, future)) continue;
            const text = render(hint, future);
            if (!text) continue;
            rest.push(text);
            future = learn(future, learnOf(hint));
        }
        return { open, ids, rest, known };
    };

    const create = (ctx) => {
        const { kindHint, numberHints, pragueHint, countryHint, nearInfo, letterHint, wordsHint, continentHint, mentions } = ctx;
        // Od 26. 12. 2026 (revize hratelnosti, hadej-kde-opravy.js, docs/sovicka/111-hadej-kde-revize.md): opravy (statesOf = státy
        // u hranice, borders = znalost z nich, endsWithKind), vzdálenost od Prahy prozradí i polohu, blízko Prahy i světadíl a stát,
        // sousedství s Českem odpadlo a pásmo mezi obratníkem a polárním kruhem není na začátku
        const v4 = ctx.v4 || null;
        const seams = v4 ? SEAM_POINTS_V4 : SEAM_POINTS;
        const verbOf = (item) => (item.k === 'stavba' ? 'stojím' : 'ležím');
        const stateOf = (item, data) => (item.k === 'stat' ? item : (item.co && data.byQ.get(item.co)) || null);
        const capitalCity = (state, data) => (state && state.cap ? data.items.find(city => city.k === 'mesto' && city.n === state.cap && city.co === state.q) || null : null);
        const partHint = (item, data) => {
            const borders = v4 && item.k !== 'stat' ? v4.statesOf(item, data) : [];
            // Na hranici jen část světadílu společná všem státům
            if (borders.length) {
                const parts = new Set(/^[A-Z]{2}$/.test(String(item.ct || '')) ? borders.map(state => partOfState.get(`${item.ct}|${state.n}`) || '') : ['']);
                const [text] = parts;
                return parts.size === 1 && text && !borders.some(state => PART_BOUNDS[state.n]) ? `Ležím ${text}.` : '';
            }
            const state = stateOf(item, data);
            if (!state || !/^[A-Z]{2}$/.test(String(item.ct || ''))) return '';
            const text = partOfState.get(`${item.ct}|${state.n}`);
            if (!text) return '';
            const bounds = PART_BOUNDS[state.n];
            if (bounds && ((bounds.minLon !== undefined && item.lo < bounds.minLon) || (bounds.maxLon !== undefined && item.lo > bounds.maxLon))) return '';
            if (item.ct === 'EU' && item.k !== 'stat') {
                const capital = capitalCity(state, data) || state;
                if (core.distanceKm(capital, item) > EUROPE_PART_KM) return '';
            }
            return `Ležím ${text}.`;
        };
        // Slovo textu odvozené od jména místa (Istanbulská provincie u Istanbulu)
        const stemOf = (text, name) => {
            const key = core.normalizeAnswer(name);
            if (key.length < 4 || /\s/.test(key)) return false;
            return core.normalizeAnswer(text).split(/\s+/).some(word => word.startsWith(key.slice(0, -1)));
        };
        const firstLetter = (name) => (/^ch/i.test(name) ? 'Ch' : name.charAt(0).toLocaleUpperCase('cs'));
        const lettersHint = (item) => {
            const parts = String(item.n || '').trim().split(/\s+/);
            if (!parts.every(part => /^\p{L}+$/u.test(part)) || /ch/i.test(item.n)) return '';
            const count = parts.join('').length;
            return parts.length > 1 ? `Moje jméno má bez mezer ${H.plural(count, 'písmeno', 'písmena', 'písmen')}.` : `Moje jméno má ${H.plural(count, 'písmeno', 'písmena', 'písmen')}.`;
        };
        const endHint = (item) => {
            const name = String(item.n || '').trim();
            if (!/\p{L}$/u.test(name)) return '';
            return `Moje jméno končí písmenem ${/ch$/i.test(name) ? 'ch' : name.slice(-1).toLocaleLowerCase('cs')}.`;
        };

        // Co prozradí vzdálenost a směr od Prahy (od 26. 12. 2026): kruh kolem Prahy a polovina mapy podle strany světa (směr je
        // podle mapy, takže „na severovýchod“ je jistě severněji i východněji). Do 1 300 km je to jistě Evropa (Tunis i Istanbul
        // jsou od 1 500 km), do 80 km jistě Česko.
        const pragueLearn = (item) => {
            const { km, side } = v4.fromPrague(item);
            const reach = km + (km < 100 ? 10 : km < 1000 ? 50 : 100);
            const box = circle(PRAGUE, reach);
            const lat = side.includes('s') ? [[PRAGUE.la, 90]] : side.includes('j') ? [[-90, PRAGUE.la]] : ALL_LAT;
            const lon = side.includes('v') ? lonSpan(PRAGUE.lo, PRAGUE.lo + 210) : side.includes('z') ? lonSpan(PRAGUE.lo - 210, PRAGUE.lo) : ALL_LON;
            return {
                lat: intersect(box.lat, lat), lon: intersect(box.lon, lon), ...(km <= SURE_EUROPE_KM && item.ct === 'EU' ? { continent: true } : {}),
                ...(km <= SURE_CZECHIA_KM && item.co === CZECHIA ? { state: true } : {})
            };
        };

        // Kandidáti: id, stupeň, povinný, váha, po kterých (after), s kterými ne (conflicts), text nebo údaje o poloze, kdy zbytečné
        // (skip) a co prozradí (learn)
        const candidatesOf = (item, data, rng) => {
            const list = [];
            const add = (hint) => { if (hint.text || (hint.facts && hint.facts.length)) list.push({ weight: 1, after: [], conflicts: [], skip: [], ...hint }); };
            const isState = item.k === 'stat';
            const state = stateOf(item, data);
            const numbers = numberHints(item);
            const prague = pragueHint(item);
            add({ id: 'druh', stage: 0, must: true, text: kindHint(item) });
            // Stupeň 1 a 2: polokoule, pásmo, strana od Prahy, rovnoběžky (místa); velikost a moře (státy); první číslo
            if (!isState) {
                add({ id: 'polokoule', stage: 1, weight: 3, facts: hemiFacts(item), skip: ['whole'] });
                const zone = zoneFacts(item);
                const temperate = Boolean(v4) && zone.length > 0 && zone[0].set.length === 2 && zone[0].set[0][0] === -POLAR;
                add(temperate ? { id: 'pasmo', stage: 2, weight: 0.7, facts: zone, skip: ['whole'], conflicts: ['rovnobezky'] }
                    : { id: 'pasmo', stage: 1, weight: 2, facts: zone, skip: ['whole'] });
                add({ id: 'strana', stage: 1, weight: 1.5, facts: sideFacts(item, !prague), skip: ['whole'] });
                add({ id: 'rovnobezky', stage: 2, weight: 1.5, facts: bandFacts(item), skip: ['whole'] });
            } else {
                if (Number.isFinite(item.a) && item.q !== CZECHIA && Math.abs(item.a - CZECHIA_AREA) > CZECHIA_AREA * 0.1) {
                    add({ id: 'velikost', stage: 1, weight: 2, text: item.a > CZECHIA_AREA ? 'Rozlohou jsem větší než Česko.' : 'Rozlohou jsem menší než Česko.', skip: ['whole'] });
                }
                if (item.mo === 0 || item.mo === 1) add({ id: 'more', stage: 1, weight: 2, text: item.mo ? 'Mám přístup k moři.' : 'Nemám přístup k moři.', skip: ['whole'] });
            }
            if (numbers[0]) add({ id: 'cislo1', stage: rng() < 0.6 ? 1 : 2, must: true, text: numbers[0] });
            add({ id: 'vzdalenost', stage: 2, must: true, text: prague, skip: ['city', 'whole', 'prague'], ...(v4 && prague ? { learn: pragueLearn(item) } : {}) });
            // Stupeň 3: kontinent, pak část kontinentu a údaje o státu
            add({ id: 'kontinent', stage: 3, must: true, text: continentHint(item), skip: ['continent', 'whole'], learn: { continent: true } });
            add({ id: 'cast', stage: 3, weight: 2, text: partHint(item, data), after: ['kontinent'], skip: ['region', 'whole'], learn: { continent: true } });
            const nearHome = Boolean(v4 && prague) && core.distanceKm(PRAGUE, item) <= LETTER_KM;
            if (!isState && state && !nearHome && !mentions(state.n, item.n) && !mentions(item.n, state.n)) {
                add({ id: 'pismeno-statu', stage: 3, weight: 2, text: `Stát, ve kterém ${verbOf(item)}, začíná na ${firstLetter(state.n)}.`, after: ['kontinent'], skip: ['state', 'whole'] });
            }
            const europe = String(item.ct || '').split('+').includes('EU');
            if (europe && state && (state.eu === 0 || state.eu === 1)) {
                const text = isState ? (state.eu ? 'Jsem členem Evropské unie.' : 'Nejsem členem Evropské unie.')
                    : `Stát, ve kterém ${verbOf(item)}, ${state.eu ? 'je' : 'není'} členem Evropské unie.`;
                add({ id: 'unie', stage: 3, weight: 1, text, after: ['kontinent'], skip: isState ? ['whole'] : ['state', 'whole'] });
            }
            if (!v4 && europe && state && state.q !== CZECHIA && (state.so === 0 || state.so === 1)) {
                const text = isState ? (state.so ? 'Sousedím s Českem.' : 'Nesousedím s Českem.')
                    : `Stát, ve kterém ${verbOf(item)}, ${state.so ? 'sousedí' : 'nesousedí'} s Českem.`;
                add({ id: 'soused', stage: 3, weight: 1, text, after: ['kontinent', 'cast'], skip: isState ? ['whole'] : ['state', 'whole'] });
            }
            if (numbers[1]) add({ id: 'cislo2', stage: rng() < 0.6 ? 3 : 4, weight: 3, text: numbers[1] });
            // Stupeň 4: stát (u státu první písmeno hlavního města), pak podrobnosti
            add({ id: 'stat', stage: 4, must: true, text: countryHint(item, data), skip: isState ? ['whole'] : ['state', 'whole'], learn: isState ? null : v4 && v4.statesOf(item, data).length ? v4.borders(item, data) : stateKnowledge(item, state) });
            if (isState) {
                if (item.ja && !mentions(item.ja, item.n)) add({ id: 'jazyk', stage: 4, weight: 1.5, text: `Můj úřední jazyk je ${item.ja}.`, skip: ['whole'] });
                if (item.cap) add({ id: 'hlavni-jmeno', stage: 4, weight: 1, text: `Moje hlavní město je ${item.cap}.`, after: ['stat'], skip: ['whole'] });
                const neighbours = (Array.isArray(item.nb) ? item.nb : []).map(q => data.byQ.get(q)).filter(Boolean);
                if (neighbours.length) {
                    const pick = neighbours[Math.floor(rng() * neighbours.length)];
                    add({ id: 'sousede', stage: 4, weight: 2, text: neighbours.length === 1 ? `Sousedím jen se státem ${pick.n}.` : `Jeden z mých sousedů je ${pick.n}.`, skip: ['whole'] });
                }
            } else {
                const near = nearInfo(item, data);
                if (near) {
                    add({ id: 'mesto', stage: 4, weight: 3, text: near.text, after: ['stat', 'hlavni'], skip: ['city', 'whole'],
                        learn: near.inCity ? { city: true } : circle(near.city, near.km * 1.1 + 10) });
                }
                if (item.rg && !mentions(item.rg, item.n) && !stemOf(item.rg, item.n)) {
                    const conflicts = near && (mentions(near.text, item.rg) || mentions(item.rg, near.city.n)) ? ['mesto'] : [];
                    add({ id: 'kraj', stage: 4, weight: 1.5, text: `Část státu, kde ${verbOf(item)}, se jmenuje ${item.rg}.`, after: ['stat'], conflicts, skip: ['city', 'whole', 'kraj'] });
                }
                if (item.k === 'mesto' && (item.hl === 0 || item.hl === 1)) {
                    add({ id: 'hlavni', stage: 4, weight: 2, text: item.hl ? 'Jsem hlavní město státu.' : 'Nejsem hlavní město státu.', skip: ['whole'] });
                } else if (item.k === 'stavba' && item.cityQ) {
                    const city = data.byQ.get(item.cityQ);
                    if (city && (city.hl === 0 || city.hl === 1)) {
                        add({ id: 'hlavni', stage: 4, weight: 2, text: city.hl ? 'Stojím v hlavním městě státu.' : 'Nestojím v hlavním městě státu.', skip: ['city', 'whole'] });
                    }
                }
            }
            // Stupeň 5: jméno
            add({ id: 'pismeno', stage: 5, must: true, text: letterHint(item) });
            add({ id: 'slova', stage: 5, weight: 1, text: wordsHint(item), after: ['pismeno'] });
            add({ id: 'pismena', stage: 5, weight: 1.5, text: lettersHint(item), after: ['pismeno'] });
            add({ id: 'konec', stage: 5, weight: 2, text: v4 && v4.endsWithKind(item) ? '' : endHint(item), after: ['pismeno', 'slova', 'pismena'] });
            // Text se jménem místa vypadne (Dillí a Nové Dillí), u údajů o poloze jméno nikdy není
            return list.filter(hint => hint.facts || !mentions(hint.text, item.n));
        };

        // Výběr: povinné a podle váhy volitelné (klíč rng^(1/váha)) do kvóty skupiny, nevyužité místo do další skupiny
        const choose = (candidates, rng) => {
            const chosen = candidates.filter(hint => hint.stage === 0 || hint.must);
            let carry = 0;
            for (const group of GROUPS) {
                const optional = candidates.filter(hint => !hint.must && group.stages.includes(hint.stage))
                    .map(hint => ({ hint, key: rng() ** (1 / hint.weight) })).sort((a, b) => b.key - a.key).map(entry => entry.hint);
                let room = group.quota + carry;
                for (const hint of optional) {
                    if (room <= 0) break;
                    if (chosen.some(other => other.conflicts.includes(hint.id) || hint.conflicts.includes(other.id))) continue;
                    chosen.push(hint);
                    room--;
                }
                carry = room;
            }
            return chosen;
        };
        // Pořadí: stupně za sebou, uvnitř stupně náhodně podle semínka, ale obecnější údaj o poloze před přesnějším (polokoule
        // před stranou od Prahy) a „after“ před svými následovníky
        const arrange = (chosen, rng) => {
            const before = new Map(chosen.map(hint => [hint.id, new Set()]));
            const ids = new Set(chosen.map(hint => hint.id));
            for (const hint of chosen) for (const id of hint.after) if (ids.has(id)) before.get(hint.id).add(id);
            const located = chosen.filter(hint => hint.facts);
            for (const a of located) for (const b of located) {
                if (a === b) continue;
                // b je přesnější: některý jeho údaj leží celý v údaji a na stejné ose (a ne naopak)
                const finer = b.facts.some(fb => a.facts.some(fa => fa.axis === fb.axis && within(fb.set, fa.set) && !within(fa.set, fb.set)));
                const coarser = a.facts.some(fa => b.facts.some(fb => fa.axis === fb.axis && within(fa.set, fb.set) && !within(fb.set, fa.set)));
                if (finer && !coarser) before.get(b.id).add(a.id);
            }
            const out = [];
            for (let stage = 0; stage <= 5; stage++) {
                const waiting = chosen.filter(hint => hint.stage === stage);
                while (waiting.length) {
                    const placed = new Set(out.map(hint => hint.id));
                    const ready = waiting.filter(hint => [...before.get(hint.id)].every(id => placed.has(id) || !waiting.some(w => w.id === id)));
                    const pool = ready.length ? ready : waiting;
                    const pick = pool[Math.floor(rng() * pool.length)];
                    out.push(pick);
                    waiting.splice(waiting.indexOf(pick), 1);
                }
            }
            return out;
        };
        // Plán kola: nápovědy bez zbytečných (vůči předchozím), každá s textem podle předchozích nápověd
        const plan = (item, data, seed = '') => {
            const rng = core.createSeededRandom(`hadej-kde-napovedy|${seed}|${item.q}`);
            const ordered = arrange(choose(candidatesOf(item, data, rng), rng), rng);
            const out = [];
            let known = emptyKnowledge();
            const texts = new Set();
            for (const hint of ordered) {
                if (out.length >= MAX_HINTS || skipped(hint, known)) continue;
                const text = render(hint, known);
                if (!text || texts.has(text)) continue;
                texts.add(text);
                const { weight: _w, must: _m, after: _a, conflicts: _c, ...kept } = hint;
                out.push({ ...kept, text });
                known = learn(known, learnOf(hint));
            }
            return out;
        };
        const hintsFor = (item, data, seed = '') => plan(item, data, seed).map(hint => hint.text);

        // Co prozradil špatný tip (tip z nabídky): stát kolem místa, město kolem místa, celek (místo leží v tipu), blízký tip,
        // a tip do CLOSE_KM: místo leží v kruhu kolem tipu (polokoule, pásmo) a kontinent, když všechna hraná místa v okolí
        // tipu (vzdálenost a CONTINENT_MARGIN_KM) leží na kontinentu tipu a v okolí není šev kontinentů (Vídeň ano, Istanbul ne).
        // Od 23. 12. 2026 k tomu hadej-kde.js přidá oblast ze všech tipů se vzdáleností (hadej-kde-oblast.js), i dalekých
        const CLOSE_KM = 500;
        const CONTINENT_MARGIN_KM = 150;
        const CITY_KM = 40;
        const continentAround = (point, km, data) => {
            const ct = String(point.ct || '');
            if (!/^[A-Z]{2}$/.test(ct)) return '';
            if (seams.some(seam => core.distanceKm(point, seam) <= km)) return '';
            for (const other of data.items) {
                if (!other.ct || other.ct === ct || other.k === 'stat') continue;
                if (core.distanceKm(point, other) <= km) return '';
            }
            return ct;
        };
        const guessKnowledge = (secret, guessItem, fb, data) => {
            if (!fb || fb.right) return {};
            if (fb.inside === 'misto') return { whole: true };
            // Stát u místa na hranici (od 26. 12. 2026): jen obdélník státu a světadíl, stát prozradí až všechny
            if (fb.inside === 'hranice') return v4 && secret.k !== 'stat' ? v4.border(secret, guessItem) : {};
            if (fb.inside === 'oblast') return { kraj: true };
            const ownState = secret.k === 'stat' ? null : data.byQ.get(secret.co);
            if (fb.inside === 'stat') return stateKnowledge(secret, guessItem);
            let delta = {};
            const sameState = secret.k !== 'stat' && guessItem.k !== 'stat' && guessItem.co && guessItem.co === secret.co;
            if (fb.inside === 'mesto') {
                delta = { ...(sameState ? stateKnowledge(secret, ownState) : {}), city: true };
                return learnDelta(delta, circle(guessItem, CITY_KM));
            }
            const km = Number(fb.km);
            if (fb.near) {
                delta = { ...(sameState ? stateKnowledge(secret, ownState) : {}), ...(secret.cityQ && guessItem.cityQ === secret.cityQ ? { city: true } : {}) };
                return learnDelta(delta, circle(guessItem, 5));
            }
            if (!(km <= CLOSE_KM)) return {};
            const step = km < 100 ? 10 : 50;
            delta = { ...circle(guessItem, km + step) };
            const ct = guessItem.k === 'stat' && !/^[A-Z]{2}$/.test(String(guessItem.ct || '')) ? '' : continentAround(guessItem, km + CONTINENT_MARGIN_KM, data);
            if (ct && ct === secret.ct) delta.continent = true;
            return delta;
        };
        // Spojení dvou znalostí (průnik poloh, příznaky)
        const learnDelta = (a, b) => {
            const out = { ...a };
            for (const axis of ['lat', 'lon']) if (b[axis]) out[axis] = a[axis] ? intersect(a[axis], b[axis]) : b[axis];
            for (const flag of FLAGS) if (b[flag]) out[flag] = true;
            return out;
        };
        return { plan, hintsFor, candidatesOf, guessKnowledge, learnDelta, CLOSE_KM, CONTINENT_MARGIN_KM, CITY_KM };
    };

    return { MAX_HINTS, GROUPS, CONTINENT_SEAMS, SEAM_POINTS, SEAM_POINTS_V4, SURE_EUROPE_KM, SURE_CZECHIA_KM, LETTER_KM, FLAGS, PARTS, PART_BOUNDS, EUROPE_PART_KM, PRAGUE, ZONES, extentOf, hemiFacts, zoneFacts, sideFacts, bandFacts, circle, lonSpan,
        within, intersect, union, emptyKnowledge, learn, stateKnowledge, render, reveal, create };
});
