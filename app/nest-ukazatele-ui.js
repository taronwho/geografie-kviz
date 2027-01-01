// Hnízdo: ukazatele potřeb, které opravdu ubývají (docs/sovicka/132-ukazatele-potreb.md), část ovladače nest-ui.js.
// Políčko potřeby se plní barvou jako nádoba. Hladina klesá plynule podle hodin od poslední péče, každá potřeba jinak rychle
// (voda nejrychleji, čistota nejpomaleji). Po návratu do Hnízda začne tam, kde ji hráč viděl naposledy, a klesne na dnešní hodnotu.
// Je to jen vzhled: pravidla péče, nemoci, růst ani „stačí jednou za den“ se nemění (Nest.needView, celé dny).
// Čas péče a naposledy ukázaná hladina jsou jen v tomhle zařízení (mudrlant.nestUkazatele); bez nich se počítá od poledne toho dne.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestUkazateleUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.nestUkazatele';
    const HOUR = 3600000;
    // Kolik zbývá po 1, 2, 3, 4 a 5 dnech od péče (po pátém dni bez péče přijde nemoc, Nest.SICK_AFTER), mezi dny rovnoměrně
    const LEFT = {
        hlad: [50, 32, 19, 8, 0], voda: [42, 27, 16, 7, 0], nalada: [58, 38, 22, 10, 0], odpocinek: [54, 35, 20, 9, 0],
        cistota: [66, 45, 27, 12, 0], teplo: [54, 36, 21, 10, 0]
    };
    // Dokud na dnešek není hotovo, nádoba není plná, ani když hráč pečoval pozdě večer
    const OPEN_MAX = 88;
    // Od kolika je barva mech, med a jantar, pod tím šípek
    const TONES = [[60, 'moss'], [36, 'honey'], [16, 'amber'], [0, 'berry']];
    // Kolik tvorů si zařízení pamatuje
    const KEEP = 16;

    const num = (x) => typeof x === 'number' && Number.isFinite(x);
    const leftAfter = (need, hours) => {
        const steps = [100, ...(LEFT[need] || LEFT.hlad)];
        const at = Math.max(0, hours) / 24;
        const i = Math.floor(at);
        return i >= steps.length - 1 ? 0 : steps[i] + (steps[i + 1] - steps[i]) * (at - i);
    };
    const toneOf = (level) => TONES.find(([from]) => level >= from)[1];
    const dayGap = (from, to) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / (24 * HOUR));
    // Hodiny od poslední péče. need = { days, today } z Nest.needView (days bez dnů, kdy hlídala babička), rec = { d: den, t: čas péče },
    // done = den poslední péče, hour = kolik je hodin
    const hoursSince = (need, { rec, done, now, today, hour }) => {
        const known = Boolean(rec && num(rec.t) && rec.t <= now && rec.d === (need.today ? today : done));
        if (known) return Math.max(0, (now - rec.t) / HOUR - 24 * Math.max(0, dayGap(rec.d, today) - need.days));
        return Math.max(0, 24 * need.days + hour - 12);
    };

    // ctx: today(), nowMs(), hour(), store { get(), set(text) }, levels (naposledy ukázané hladiny, sdílí je i nest-prechody-ui.js)
    const create = (ctx) => {
        const { levels, store } = ctx;
        let mem = null;
        const memory = () => {
            if (mem) return mem;
            try { mem = JSON.parse(store.get() || '{}'); } catch (error) { mem = {}; }
            if (!mem || typeof mem !== 'object' || Array.isArray(mem)) mem = {};
            return mem;
        };
        const recOf = (who, need) => { const one = memory()[who]; const rec = one && one[need]; return rec && typeof rec === 'object' ? rec : null; };
        // Doplní potřebám tvora show (kolik zbývá v %) a from (odkud má hladina klesat nebo stoupat)
        const fill = (who, needs, done) => needs.map(need => {
            const today = ctx.today();
            const now = ctx.nowMs();
            let rec = recOf(who, need.id);
            // Hotovo dnes a zařízení to ještě nevidělo: čas péče je teď
            const care = need.today && !(rec && rec.d === today && num(rec.t));
            if (care) {
                rec = { ...(rec || {}), d: today, t: now };
                memory()[who] = { ...memory()[who], [need.id]: rec };
            }
            const hours = hoursSince(need, { rec, done: done[need.id], now, today, hour: ctx.hour() });
            const show = Math.round(Math.min(need.today ? 100 : OPEN_MAX, leftAfter(need.id, hours)));
            const key = `${who}|${need.id}`;
            const last = levels[key] !== undefined ? levels[key] : rec && num(rec.l) ? rec.l : need.today ? show : 100;
            levels[key] = show;
            return { ...need, show, from: Math.max(0, Math.min(100, last)) };
        });
        // Znovu pohráno nebo uspáno: nádoba je zase plná
        const refill = (who, need) => { const rec = recOf(who, need); memory()[who] = { ...memory()[who], [need]: { ...(rec || {}), d: ctx.today(), t: ctx.nowMs() } }; };
        // Co hráč opravdu viděl (volá se po vykreslení, ne z předkreslené kopie vedlejšího místa)
        const keep = () => {
            const data = memory();
            for (const [key, level] of Object.entries(levels)) {
                const at = key.lastIndexOf('|');
                const who = key.slice(0, at);
                const need = key.slice(at + 1);
                const rec = recOf(who, need);
                // (tvor na konec: nejdéle neviděný vypadne první)
                const one = { ...data[who], [need]: { ...(rec || {}), l: level } };
                delete data[who];
                data[who] = one;
            }
            for (const who of Object.keys(data).slice(0, -KEEP)) delete data[who];
            const text = JSON.stringify(data);
            try { if (store.get() !== text) store.set(text); } catch (error) { /* bez úložiště */ }
        };
        // Nádoba v políčku: hladina (data-fill, posun shora dolů) a pruh, který od minula ubyl
        const tank = (need) => `<span class="hn-tank hn-tank-${toneOf(need.show)}${need.from > need.show ? ' hn-tank-down' : need.from < need.show ? ' hn-tank-up' : ''}" data-fill="${need.show}" data-fill-from="${need.from}" aria-hidden="true"><i class="hn-tank-gone"></i><i class="hn-tank-fill"></i></span>`;
        return { fill, refill, keep, tank };
    };
    return { create, leftAfter, hoursSince, toneOf, LEFT, OPEN_MAX, KEY };
});
