// Hnízdo: rodné jméno a zvykání na nové jméno, část logiky nest.js (docs/sovicka/41-rodne-jmeno.md). Přání správce hry: jméno se
// v dospělosti drží. Mládě jde přejmenovat hned jako dřív. Jméno, které tvor má v den dospění, se uloží natrvalo jako rodné jméno
// (c.rn) a už se nemění. Dospělý si na nové jméno zvyká JMENO_DNY dní (c.nz = { n: nové jméno, d: den začátku zvykání }): do té
// doby se všude jmenuje jako dřív, pak se jméno přepne samo (settle). Zvykání jde zrušit, nebo zadat jiné jméno (začne znovu).
// c.nameAt je okamžik posledního rozhodnutí o jménu (přejmenování, začátek či zrušení zvykání); přepnutí po zvykání ho nemění,
// takže při sloučení dvou zařízení vyhraje novější rozhodnutí celé (jméno i zvykání) a rodné jméno se po uložení nepřepíše.
// Přenos jinému hráči (dar, výměna, Burza): jméno i c.rn jdou s tvorem, zvykání ne (c.nz zahodí server a příjem v nest-vymeny.js).
// Tvor, který přijde bez jména, dostane první jméno hned a to je jeho rodné jméno.
// nest.js volá create(ctx) vedle párů (nest-par.js); výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantNestJmeno = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const { addDays, cleanName, clone, dayNum, fail, isAdult, isDay, isObject, pragueDayOf } = ctx;

    // Kolik dní si dospělý tvor zvyká na nové jméno
    const JMENO_DNY = 14;
    // Dospělý: dospělost zapsaná (c.adult), nebo už dorostl (zápis přijde při nejbližším usazení)
    const grownUp = (c) => Boolean(c && c.hatched) && (Boolean(c.adult) || isAdult(c));
    // Den, kdy se jméno přepne (zvykání skončí)
    const switchDay = (nz) => addDays(nz.d, JMENO_DNY);

    // --- Čištění (cleanCreature): rn = rodné jméno, nz = rozpracované přejmenování dospělého ---
    // Dospělý se jménem, který rodné jméno ještě nemá (starší uložení, záloha, přijatý tvor bez rn), dostane za rodné své současné
    // jméno. Vejce ani mládě nic z toho nemají.
    const cleanJmeno = (raw, out) => {
        if (!out.hatched) return;
        const rn = cleanName(raw.rn);
        if (rn) out.rn = rn;
        else if (out.name && grownUp(out)) out.rn = out.name;
        if (!out.rn || !isObject(raw.nz) || !isDay(raw.nz.d)) return;
        const n = cleanName(raw.nz.n);
        if (n && n !== out.name) out.nz = { n, d: raw.nz.d };
    };

    // --- Sloučení dvou zařízení (mergeCreature): novější rozhodnutí o jméně vyhrává celé, rodné jméno se nepřepíše ---
    const mergeJmeno = (x, y, out) => {
        let win = y.nameAt > x.nameAt ? y : x;
        if (x.nameAt === y.nameAt && Boolean(x.nz) !== Boolean(y.nz)) {
            // Stejné rozhodnutí: jedno zařízení už zvykání dokončilo (jméno = nové), nebo starší verze aplikace zvykání nezná
            // (jméno = dosavadní, nz chybí). Dokončené vyhrává, jinak zvykání zůstane.
            const busy = x.nz ? x : y;
            const other = busy === x ? y : x;
            win = other.name === busy.nz.n ? other : busy;
        }
        const other = win === x ? y : x;
        out.name = win.name || other.name;
        out.nameAt = Math.max(x.nameAt, y.nameAt);
        delete out.nz;
        delete out.rn;
        // Rodné jméno: když ho má jen jedno zařízení, platí to; když obě různé, to od dřívější dospělosti (pak to dřív v abecedě),
        // ať je výsledek na obou zařízeních stejný
        const order = (c) => `${c.adult || '9999-99-99'}|${c.rn}`;
        const born = [x, y].filter(c => c.rn).sort((a, b) => (order(a) < order(b) ? -1 : order(a) > order(b) ? 1 : 0))[0];
        if (born) out.rn = born.rn;
        else if (out.hatched && out.name && grownUp(out)) out.rn = out.name;
        if (out.rn && win.nz && win.nz.n !== out.name) out.nz = { n: win.nz.n, d: win.nz.d };
    };

    // --- Usazení (settle): rodné jméno v den dospění, přepnutí jména po zvykání. events: { kind: 'jmeno', id, from, to } ---
    const settleJmena = (state, today, events = []) => {
        for (const [id, c] of Object.entries(state.c)) {
            if (!c.hatched || c.w === 'memory') continue;
            if (!c.rn && c.name && grownUp(c)) c.rn = c.name;
            if (!c.nz) continue;
            if (c.nz.n === c.name) { delete c.nz; continue; }
            if (isDay(today) && today >= switchDay(c.nz)) {
                events.push({ kind: 'jmeno', id, from: c.name, to: c.nz.n });
                c.name = c.nz.n;
                delete c.nz;
            }
        }
        return events;
    };

    // --- Přejmenování (profil tvora, tužka u jména). Vrací { state, ok, now (platí hned), next (zvyká si), left, cancel, same } ---
    // Mládě a tvor bez rodného jména (dospělý, který přišel bez jména): jméno platí hned, u dospělého se stane rodným.
    // Dospělý s rodným jménem: začne zvykání (JMENO_DNY dní). Dosavadní jméno zvykání zruší, jiné nové jméno ho začne znovu.
    const rename = (input, id, name, now = Date.now(), today = '') => {
        const c0 = input.c[id];
        const clean = cleanName(name);
        if (!c0 || !c0.hatched || !clean) return fail(input, 'Jméno nejde uložit.');
        const state = clone(input);
        const c = state.c[id];
        if (!grownUp(c) || !c.rn) {
            c.name = clean;
            c.nameAt = now;
            delete c.nz;
            if (grownUp(c)) c.rn = clean;
            return { state, ok: true, now: true };
        }
        if (clean === c.name) {
            if (!c.nz) return { state: input, ok: true, same: true };
            delete c.nz;
            c.nameAt = now;
            return { state, ok: true, cancel: true };
        }
        if (c.nz && c.nz.n === clean) return { state: input, ok: true, same: true, next: clean, left: daysLeft(c, isDay(today) ? today : pragueDayOf(now)) };
        c.nz = { n: clean, d: isDay(today) ? today : pragueDayOf(now) };
        c.nameAt = now;
        return { state, ok: true, next: clean, left: JMENO_DNY };
    };
    // Zrušit zvykání: zůstane dosavadní jméno
    const cancelRename = (input, id, now = Date.now()) => {
        const c0 = input.c[id];
        if (!c0 || !c0.nz) return fail(input, 'Na nové jméno si nezvyká.');
        const state = clone(input);
        delete state.c[id].nz;
        state.c[id].nameAt = now;
        return { state, ok: true };
    };
    // Kolik dní zvykání ještě zbývá (aspoň 1, dokud se jméno nepřepne)
    const daysLeft = (c, today) => (c && c.nz && isDay(today) ? Math.max(1, dayNum(switchDay(c.nz)) - dayNum(today)) : 0);
    // Pro okna: { name, born (rodné jméno, jen když se liší od současného), next (nové jméno při zvykání), left (dní), at (den přepnutí),
    // adult (přejmenování půjde přes zvykání) }
    const nameInfo = (c, today) => {
        if (!c) return null;
        const due = c.nz && isDay(today) && today >= switchDay(c.nz);
        const name = due ? c.nz.n : c.name;
        const next = c.nz && !due ? c.nz.n : '';
        return {
            name, born: c.rn && c.rn !== name ? c.rn : '', next, left: next ? daysLeft(c, today) : 0, at: next ? switchDay(c.nz) : '',
            adult: grownUp(c) && Boolean(c.rn)
        };
    };
    // Vývojář (zkušební režim): zvykání hned hotové (začátek se posune o JMENO_DNY dní zpátky, settle jméno přepne)
    const devNameNow = (input, id, today) => {
        const c0 = input.c[id];
        if (!c0 || !c0.nz) return fail(input, 'Na nové jméno si nezvyká.');
        const state = clone(input);
        state.c[id].nz = { ...state.c[id].nz, d: addDays(today, -JMENO_DNY) };
        return { state, ok: true };
    };

    return { JMENO_DNY, grownUp, cleanJmeno, mergeJmeno, settleJmena, rename, cancelRename, nameInfo, devNameNow };
});
