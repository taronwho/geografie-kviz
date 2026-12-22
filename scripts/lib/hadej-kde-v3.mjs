// Hádej, kde jsem: pole pro nápovědy od hádanky 23. 12. 2026 (přání hráče 22. 12. 2026: víc druhů nápověd, hadej-kde-napovedy.js,
// docs/sovicka/66-hadej.md). Doplní je do hraných míst v data/hadej-kde.json. Místa, úrovně, polohy ani čísla starých nápověd
// se nemění, takže hádanky dne do 22. 12. 2026 mají nápovědy beze změny.
// Proč data: tyhle údaje se z polohy a čísel spolehlivě spočítat nedají. Odpovědi už jednou pečlivě spočítalo sestavení Hádej,
// co jsem (data/hadej-co.json, sporné hodnoty tam odpověď nemají), takže obě hry říkají o stejném místě totéž.
//   bb: obdélník kolem obrysu ostrova nebo jezera [jih, sever, západ, východ] ve stupních (z data/mapa-tvary.json, zaokrouhlený
//       ven na setiny). Polokoule, pásmo, rovnoběžky a strana od Prahy pak platí pro celý ostrov (Velká Británie sahá
//       jižněji než Praha, Viktoriino jezero leží přes rovník). Obrys přes 180. poledník má délky za 180.
//   hl: 1 = město je hlavní město svého státu, 0 = není (Hádej, co jsem: hlavni, sporná hlavní města odpověď nemají).
//   rg: část státu první úrovně (kraj, spolková země, stát USA) s českým názvem (Hádej, co jsem: region, z Wikidat).
//   mo, ja, eu, so (jen státy): přístup k moři, jediný úřední jazyk, člen Evropské unie, soused Česka (Hádej, co jsem: more,
//       jazyk, eu, soused).
// Použití: scripts/build-hadej-kde-v3.mjs (doplní hotová data) a scripts/lib/hadej-kde-data.mjs (nové sestavení).

export const V3_FIELDS = ['bb', 'hl', 'rg', 'mo', 'ja', 'eu', 'so'];
const BOX_KINDS = new Set(['ostrov', 'jezero']);
// Druhy Hádej, co jsem, které jsou v Hádej, kde jsem stavbou
const BUILDING_KINDS = new Set(['most', 'hrad', 'vez', 'chram', 'palac', 'stadion', 'budova']);
const SAME_KIND = { stat: ['stat'], mesto: ['mesto'], hora: ['hora'], jezero: ['jezero'], ostrov: ['ostrov'], stavba: [...BUILDING_KINDS] };

// Obrys z data/mapa-tvary.json (stejný zápis jako question-map.js decodeShape): kroužky oddělené „;“, první bod a pak rozdíly
// v tisícinách stupně. Čára (řeka, „~“) obdélník nedostane.
export const boxOfShape = (encoded) => {
    if (typeof encoded !== 'string' || !encoded || encoded.startsWith('~')) return null;
    let s = Infinity, n = -Infinity, w = Infinity, e = -Infinity;
    for (const text of encoded.split(';')) {
        const numbers = text.split(',').map(Number);
        let lat = 0, lon = 0;
        for (let i = 0; i + 1 < numbers.length; i += 2) {
            lat += numbers[i];
            lon += numbers[i + 1];
            s = Math.min(s, lat / 1000); n = Math.max(n, lat / 1000);
            w = Math.min(w, lon / 1000); e = Math.max(e, lon / 1000);
        }
    }
    if (![s, n, w, e].every(Number.isFinite)) return null;
    const down = (v) => Math.floor(v * 100 - 1e-9) / 100;
    const up = (v) => Math.ceil(v * 100 + 1e-9) / 100;
    return [down(s), up(n), down(w), up(e)];
};

// Odpovědi Hádej, co jsem podle QID: { druh, otázka → odpověď }
const answersOf = (co) => {
    const map = new Map();
    for (const row of co.items || []) {
        const [q, , kind, , answers] = row;
        const order = co.qs[kind] || [];
        map.set(q, { kind, get: (name) => { const at = order.indexOf(name); return at < 0 || !Array.isArray(answers) ? undefined : answers[at]; } });
    }
    return map;
};
const bit = (value) => (value === 0 || value === 1 ? value : undefined);
const text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

export const extendKdeV3 = (inputItems, { co, shapes }) => {
    const items = inputItems.map(item => Object.fromEntries(Object.entries(item).filter(([key]) => !V3_FIELDS.includes(key))));
    const answers = answersOf(co);
    const report = { bb: 0, hl: 0, rg: 0, mo: 0, ja: 0, eu: 0, so: 0, jinyDruh: 0 };
    for (const item of items) {
        if (!(item.t > 0)) continue;
        if (BOX_KINDS.has(item.k) && shapes) {
            const box = boxOfShape(shapes[item.q]);
            // Obrys musí sedět s polohou místa (jinak by šlo o jiné místo se stejným QID nebo chybu obrysu)
            if (box && item.la >= box[0] - 0.5 && item.la <= box[1] + 0.5) { item.bb = box; report.bb++; }
        }
        const found = answers.get(item.q);
        if (!found) continue;
        if (!(SAME_KIND[item.k] || []).includes(found.kind)) { report.jinyDruh++; continue; }
        const set = (field, value) => { if (value !== undefined) { item[field] = value; report[field]++; } };
        if (item.k === 'stat') {
            set('mo', bit(found.get('more')));
            set('ja', text(found.get('jazyk')));
            set('eu', bit(found.get('eu')));
            set('so', bit(found.get('soused')));
        } else {
            if (item.k === 'mesto') set('hl', bit(found.get('hlavni')));
            const region = text(found.get('region'));
            if (region && region !== item.n) set('rg', region);
        }
    }
    return { items, report };
};
