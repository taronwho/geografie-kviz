// Hnízdo: božská vejce (docs/sovicka/134-bozska-vejce.md). PŘIPRAVENO, NEZAPOJENO: soubor není v index.html, sw.js ani v nasazení,
// čeká na obrázky. Čistá logika bez DOMu: Cesta sedmi pečetí (vejce se probudí), světlo vědění (21 hvězd, vejce se vylíhne) a kdo se
// z vejce vylíhne. Nic z toho nepadá náhodou, nemá termín a neubývá, takže se nemění žádná šance na ostatní vejce.
// Všechno se počítá podle jedinečných klíčů (den, hra, téma, otázka), proto jde spojit dvě zařízení bez dvojího započtení (merge).
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = create();
    else root.MudrlantNestBozske = create();
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const STARS = 21;             // hvězd do vylíhnutí (třikrát sedm), za den nejvýš jedna
    const CORRECT_DAY = 10;       // správných odpovědí za den do Pečeti vědění
    // Světové strany: strážce, jeho témata a karta do Karetního duelu. Každé téma kvízu patří právě jedné straně
    const STRANY = {
        vychod: { sp: 'azurovy-drak', topics: ['biologie', 'chemie', 'fyzika', 'geologie'], card: 'jaro', light: 'tyrkysové' },
        jih: { sp: 'rudy-ptak', topics: ['umeni', 'hudba', 'literatura', 'film'], card: 'leto', light: 'červánkové' },
        zapad: { sp: 'bily-tygr', topics: ['sport', 'jidlo', 'technika', 'architektura'], card: 'podzim', light: 'stříbrné' },
        sever: { sp: 'cerna-zelva', topics: ['zemepis', 'vlajky', 'historie', 'mytologie'], card: 'zima', light: 'modré' }
    };
    const SIDES = Object.keys(STRANY);
    const GUARDIANS = SIDES.map(side => STRANY[side].sp);
    // Pečeti: goal = kolik různých klíčů, key = co je klíč (kvůli dvěma zařízením vždy něco, co se opakovat nedá)
    const PECETI = {
        vedeni: { name: 'Pečeť vědění', goal: 20, text: 'Odpověz za den desetkrát správně. Stačí dvacet takových dnů.' },
        pece: { name: 'Pečeť péče', goal: 20, text: 'Splň za den všechno, co tvor potřebuje. Stačí dvacet takových dnů.' },
        odvaha: { name: 'Pečeť odvahy', goal: 10, text: 'Dohraj deset her v Karetním duelu nebo Dobývání. Nemusíš vyhrát.' },
        den: { name: 'Pečeť dne', goal: 40, text: 'Dohraj čtyřicet denních her.' },
        uceni: { name: 'Pečeť učení', goal: 8, text: 'Nauč tvory osm nových věcí v záložce Učit se.' },
        obzor: { name: 'Pečeť obzoru', goal: 12, text: 'Odpověz správně ve dvanácti různých tématech.' },
        cesta: { name: 'Pečeť cesty', goal: 8, text: 'Vyzkoušej osm různých her.' }
    };
    const SEALS = Object.keys(PECETI);
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const KEY = /^[a-z0-9|:._-]{1,64}$/i;
    const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const isDay = (value) => typeof value === 'string' && DAY.test(value);
    const sideOf = (topic) => SIDES.find(side => STRANY[side].topics.includes(topic)) || '';

    // n = kolikáté vejce (0 až 3), p = klíče pečetí, h = hvězdy podle dnů { den: strana }, w = den probuzení, got = vylíhlí { n: druh }
    const empty = () => ({ n: 0, p: {}, h: {}, w: '', got: {} });
    const seal = (list, id) => [...new Set((Array.isArray(list) ? list : []).filter(key => typeof key === 'string' && KEY.test(key)))].sort().slice(0, PECETI[id].goal);
    const stars = (raw) => Object.fromEntries(Object.entries(isObject(raw) ? raw : {}).filter(([day, side]) => isDay(day) && has(STRANY, side)).sort(([a], [b]) => (a < b ? -1 : 1)).slice(0, STARS));
    const clean = (raw) => {
        const out = empty();
        if (!isObject(raw)) return out;
        for (const [n, sp] of Object.entries(isObject(raw.got) ? raw.got : {})) if (/^[0-3]$/.test(n) && GUARDIANS.includes(sp) && !Object.values(out.got).includes(sp)) out.got[n] = sp;
        out.n = Math.min(GUARDIANS.length, Math.max(Number.isInteger(raw.n) && raw.n > 0 ? raw.n : 0, ...Object.keys(out.got).map(n => Number(n) + 1)));
        if (raw.n !== out.n) return out; // rozdělaná cesta patřila k vejci, které se už vylíhlo
        for (const id of SEALS) { const keys = seal(isObject(raw.p) ? raw.p[id] : [], id); if (keys.length) out.p[id] = keys; }
        out.w = isDay(raw.w) && sealsDone(out) ? raw.w : '';
        if (out.w) out.h = stars(raw.h);
        return out;
    };
    const have = (state, id) => (state.p[id] || []).length;
    const sealDone = (state, id) => have(state, id) >= PECETI[id].goal;
    const sealsDone = (state) => SEALS.every(id => sealDone(state, id));
    const finished = (state) => state.n >= GUARDIANS.length;   // všichni strážci jsou doma, další vejce nespí
    const phase = (state) => (finished(state) ? 'konec' : !state.w ? 'spi' : Object.keys(state.h).length >= STARS ? 'lihne' : 'sviti');

    // Přidá klíč k pečeti. { state, changed, seal: pečeť se právě dokončila, awake: vejce se právě probudilo }
    const add = (input, id, key, today) => {
        const same = { state: input, changed: false, seal: false, awake: false };
        if (!has(PECETI, id) || typeof key !== 'string' || !KEY.test(key) || !isDay(today) || phase(input) !== 'spi' || sealDone(input, id) || (input.p[id] || []).includes(key)) return same;
        const state = { ...input, p: { ...input.p, [id]: [...(input.p[id] || []), key].sort() } };
        const awake = sealsDone(state);
        if (awake) state.w = today;
        return { state, changed: true, seal: sealDone(state, id), awake };
    };
    // Co se v aplikaci stalo → pečeti. Události: { type: 'odpovedi', day, correct } (správných za celý den), { type: 'tema', topic },
    // { type: 'pece', day }, { type: 'souboj', id }, { type: 'denni', day, game }, { type: 'uceni', id }, { type: 'hra', game }
    const keysOf = (e) => {
        if (e.type === 'odpovedi') return e.correct >= CORRECT_DAY ? [['vedeni', e.day]] : [];
        if (e.type === 'tema') return sideOf(e.topic) ? [['obzor', e.topic]] : [];
        if (e.type === 'pece') return [['pece', e.day]];
        if (e.type === 'souboj') return [['odvaha', String(e.id || '')]];
        if (e.type === 'denni') return [['den', `${e.day}|${e.game}`]];
        if (e.type === 'uceni') return [['uceni', String(e.id || '')]];
        return e.type === 'hra' ? [['cesta', String(e.game || '')]] : [];
    };
    const event = (input, e, today) => {
        let state = input;
        const seals = [];
        let awake = false;
        for (const [id, key] of keysOf(e || {})) {
            const step = add(state, id, key, today);
            state = step.state;
            if (step.seal) seals.push(id);
            awake = awake || step.awake;
        }
        return { state, changed: state !== input, seals, awake };
    };
    // Hvězda dne: první správná odpověď dne po probuzení. Den probuzení se počítá, dny zpětně ne. Barva = strana, ze které hráč toho
    // dne odpověděl správně nejvíckrát (counts = { téma: počet }), při shodě první v pořadí; během dne se smí změnit
    const star = (input, day, counts) => {
        const same = { state: input, changed: false, fresh: false, ready: false };
        if (!input.w || !isDay(day) || day < input.w || finished(input)) return same;
        const sums = SIDES.map(side => STRANY[side].topics.reduce((sum, topic) => sum + Math.max(0, Number(counts && counts[topic]) || 0), 0));
        const best = Math.max(...sums);
        const fresh = !has(input.h, day);
        if (!best || (fresh && Object.keys(input.h).length >= STARS)) return same;
        const side = SIDES[sums.indexOf(best)];
        if (input.h[day] === side) return same;
        const state = { ...input, h: { ...input.h, [day]: side } };
        return { state, changed: true, fresh, ready: fresh && phase(state) === 'lihne' };
    };
    // Kdo se vylíhne: strážce strany s nejvíc hvězdami, kterého hráč ještě nemá. Vždy někdo nový. Hráči se to předem neříká
    const guardianFor = (state) => {
        const owned = Object.values(state.got);
        const n = (side) => Object.values(state.h).filter(one => one === side).length;
        const side = SIDES.filter(one => !owned.includes(STRANY[one].sp)).sort((a, b) => n(b) - n(a) || SIDES.indexOf(a) - SIDES.indexOf(b))[0];
        return side ? STRANY[side].sp : '';
    };
    // Vylíhnutí: { state, ok, sp, id }. Id tvora je pro každé vejce stálé, takže dvě zařízení nevytvoří dva tvory
    const hatch = (input) => {
        if (phase(input) !== 'lihne') return { state: input, ok: false, sp: '', id: '' };
        const sp = guardianFor(input);
        return { state: { ...empty(), n: input.n + 1, got: { ...input.got, [input.n]: sp } }, ok: true, sp, id: `bozske-${input.n}` };
    };
    // Dvě zařízení: stejné vejce = sjednocení klíčů a hvězd, jinak platí to dál došlé. Kdo se vylíhl, se bere vždy celé z jedné strany
    // (dál došlé, při shodě první podle pořadí strážců), aby hráč neměl dva stejné; druh tvora bozske-<n> se po spojení řídí podle got
    const merge = (left, right) => {
        const order = (s) => Object.keys(s.got).sort().map(n => GUARDIANS.indexOf(s.got[n])).join('');
        const [a, b] = [clean(left), clean(right)].sort((x, y) => y.n - x.n || (order(x) < order(y) ? -1 : order(x) > order(y) ? 1 : 0));
        const got = { ...a.got };
        if (a.n !== b.n) return a;
        const out = { n: a.n, got, p: {}, h: {}, w: '' };
        for (const id of SEALS) out.p[id] = [...(a.p[id] || []), ...(b.p[id] || [])];
        for (const day of new Set([...Object.keys(a.h), ...Object.keys(b.h)])) out.h[day] = [a.h[day], b.h[day]].filter(Boolean).sort((x, y) => SIDES.indexOf(x) - SIDES.indexOf(y))[0];
        const whole = SEALS.every(id => new Set(out.p[id]).size >= PECETI[id].goal);
        out.w = [a.w, b.w].filter(Boolean).sort()[0] || '';
        // Pečeti doplnilo až spojení: vejce se probudí při příštím otevření (wake)
        return clean(whole ? out : { ...out, w: '' });
    };
    const wake = (input, today) => (phase(input) === 'spi' && sealsDone(input) && isDay(today) ? { state: { ...input, w: today }, awake: true } : { state: input, awake: false });
    const view = (state) => ({
        phase: phase(state), eggs: state.n, stars: Object.keys(state.h).length, goal: STARS,
        light: Object.keys(state.h).length ? STRANY[state.h[Object.keys(state.h).sort().pop()]].light : '',
        seals: SEALS.map(id => ({ id, name: PECETI[id].name, text: PECETI[id].text, have: Math.min(have(state, id), PECETI[id].goal), goal: PECETI[id].goal, done: sealDone(state, id) }))
    });
    return { STARS, CORRECT_DAY, STRANY, SIDES, GUARDIANS, PECETI, SEALS, sideOf, empty, clean, add, event, star, phase, guardianFor, hatch, merge, wake, view };
});
