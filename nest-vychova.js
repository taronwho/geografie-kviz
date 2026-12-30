// Hnízdo: výchova, část logiky nest.js (docs/sovicka/135-vychova-a-predmety.md, schváleno hráčem 27. 12. 2026).
// Jídlo posiluje útok nebo výdrž, hraní učí schopnost. Tvor si obojí nese do Karetního duelu:
// - útok nebo výdrž (vy.t): 'a' = útok (maso, ryby a hmyz), 'h' = výdrž (rostliny, semínka a sušenky), 'V' = obojí (vyrovnaný). Ustálí se,
//   když tvor začne dospívat (fáze 4). Dva body dostane strana, která má aspoň dvě třetiny dnů, jinak je tvor vyrovnaný a má po jednom
//   (přání uživatele 29. 12. 2026). Vyrovnaný není žádné jídlo, jen výsledek. Přibyl později a starší verze aplikace písmeno V nezná: při
//   načtení ho vynechá. Velké V je v abecedě před a i h, při sloučení zařízení proto vyrovnaná volba vždy zůstane (mergeVychova).
// - schopnost (vy.s): 'r' = rychlost, 'l' = lov, 's' = uspávání, 'p' = pomoc, 'b' = ochrana (bránit), 'c' = léčení (z latinského cura), podle
//   hraček. Ustálí se v dospělosti (fáze 5). Ochrana a léčení přibyly až po první verzi: zařízení se starší verzí jejich písmena nezná a při
//   načtení je vynechá. Proto jsou v abecedě před ostatními, při sloučení zařízení tak nová schopnost vždy zůstane (mergeVychova).
// Zápis u tvora:
// - c.vc = den → dva znaky „jídlo a hračka“ prvního krmení a hraní dne: a, h, 0 = nic neučí (barevná kulička, hraní bez hračky),
//   . = ten den ještě nebylo. Po ustálení obou voleb se dny zahodí.
// - c.vy = { t, s, n, o } = ustálená výchova; n = kolikrát se dospělému tvorovi vybrala znovu s Bylinkou zapomnění (forgetVychova, oddíl 138;
//   vyšší n má při sloučení zařízení přednost), o = které poloviny už hráč viděl oznámené ('t', 's', 'ts'), ať se oznámení ukáže právě
//   jednou i na dvou zařízeních (seeVychova).
// U schopnosti rozhoduje, čeho bylo víc dnů, při shodě to, co dostal naposled. Kdo dostával jen věci, které nic neučí, má výdrž a schopnost podle
// povahy. Vynechaný den nic nebere. Tvor, který vyrostl ještě před tímhle pravidlem (žádný zápis), čeká na volbu hráče (jednou) a do té
// doby má totéž co ten, koho nikdo neučil.
// nest.js volá create(ctx); výstupy jsou ve veřejném API Nest.*. Čistá logika bez DOMu a bez sítě.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestVychova = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Co dělá které jídlo a hračka (barevné kuličky tu schválně nejsou, dělají jen barvu)
    const FOOD_BODY = {
        brouci: 'a', zizalky: 'a', rybicka: 'a', maso: 'a',
        'mysi-susenka': 'h', seminka: 'h', olejnicka: 'h', papricka: 'h', datle: 'h', pampeliska: 'h',
        // Druhá várka (oddíl 138, nest-predmety.js)
        losos: 'a', sardinky: 'a', 'krabi-klepeto': 'a', 'susene-maso': 'a', larvy: 'a', kobylky: 'a',
        houby: 'h', repa: 'h', hrozny: 'h', jahody: 'h', 'orechovy-kolac': 'h', 'plastev-medu': 'h'
    };
    const TOY_SKILL = {
        klubicko: 'r', 'micek-z-peri': 'r', houpacka: 'r',
        'pericko-na-proutku': 'l', siska: 'l', 'papirovy-drak': 'l', 'schovany-poklad': 'l',
        bubliny: 's', zrcatko: 's', 'duhovy-hranol': 's',
        zvonecek: 'p', bubinek: 'p', loutka: 'p',
        tunel: 'b', 'dreveny-stit': 'b', 'stan-z-vetvi': 'b',
        'pohadkova-knizka': 'c', 'doktorsky-kufrik': 'c', 'plysovy-medvidek': 'c'
    };
    const FOOD_KINDS = ['h', 'a'];
    const EVEN = 'V';
    const BODIES = ['h', EVEN, 'a'];
    const SKILLS = ['r', 'l', 's', 'p', 'b', 'c'];
    // Schopnost, když tvora žádná hračka nic nenaučila: podle povahy (PERSONALITIES). Nemění se ani s novou schopností: tvorům, kteří se
    // řídí povahou, by se sama vyměnila (Ochranu a Léčení proto učí jen hračky)
    const PERS_SKILL = { hrava: 'r', zvidava: 'l', statecna: 'l', klidna: 's', mazliva: 'p', mlsna: 'p' };
    // Popisky pro obrazovky: name = štítek na kartě jídla a hračky i v profilu, gives = co karta dělá, low = v půlce věty, strong a has = „posílená výdrž“ a „má o 2 vyšší výdrž“ (slovo tělo hráč nikde neuvidí, přání uživatele 27. 12. 2026), learnt = „umí …“
    const BODY_INFO = {
        h: { name: 'Výdrž', low: 'výdrž', gives: 'Posílí výdrž', use: 'V Karetním duelu posílí výdrž.', strong: 'posílená výdrž', has: 'o 2 vyšší výdrž', from: 'rostliny, semínka, sušenky' },
        V: { name: 'Obojí', low: 'útok i výdrž', strong: 'posílený útok i výdrž', has: 'o 1 vyšší útok i výdrž' },
        a: { name: 'Útok', low: 'útok', gives: 'Posílí útok', use: 'V Karetním duelu posílí útok.', strong: 'posílený útok', has: 'o 2 vyšší útok', from: 'maso, ryby, hmyz' }
    };
    const SKILL_INFO = {
        r: { name: 'Rychlost', gives: 'Učí rychlosti', use: 'Učí schopnost Rychlost do Karetního duelu.', from: 'Klubíčko, Míček z peří nebo Houpačka' },
        l: { name: 'Lov', gives: 'Učí lovu', use: 'Učí schopnost Lov do Karetního duelu.', from: 'Peříčko na proutku, Šiška, Papírový drak nebo Schovaný poklad' },
        s: { name: 'Uspávání', gives: 'Učí uspávání', use: 'Učí schopnost Uspávání do Karetního duelu.', from: 'Bubliny, Zrcátko nebo Duhový hranol' },
        p: { name: 'Pomoc', gives: 'Učí pomoci', use: 'Učí schopnost Pomoc do Karetního duelu.', from: 'Zvoneček, Bubínek nebo Loutka' },
        b: { name: 'Ochrana', gives: 'Učí ochraně', use: 'Učí schopnost Ochrana do Karetního duelu.', from: 'Tunel, Dřevěný štít nebo Stan z větví' },
        c: { name: 'Léčení', gives: 'Učí léčení', use: 'Učí schopnost Léčení do Karetního duelu.', from: 'Pohádková knížka, Doktorský kufřík nebo Plyšový medvídek' }
    };
    const BODY_PHASE = 4;
    const SKILL_PHASE = 5;
    const HALVES = ['t', 's'];
    const NONE = '0';
    const BLANK = '.';
    const MAX_DAYS = 120;
    const MAX_N = 99;
    const PICK_BOTH = 'Vyber, co bude posílené, a k tomu schopnost.';

    const FORGET_ITEM = 'bylinka-zapomneni';

    const create = ({ balance, bezVychovy, clone, fail, growOf, growth, isDay, isObject, persOf, phaseOf, useItem }) => {
        // bezVychovy(c) = božský tvor: v duelu nemá kartu tvora, ale prostředí (oddíl 180), takže ho jídlo ani hraní nic do duelu neučí
        const pickOf = (v, pos) => (v ? v[pos] : BLANK);
        const okFood = (ch) => FOOD_KINDS.includes(ch) || ch === NONE || ch === BLANK;
        const okToy = (ch) => SKILLS.includes(ch) || ch === NONE || ch === BLANK;
        const cleanLog = (raw) => {
            const out = {};
            if (isObject(raw)) for (const day of Object.keys(raw).filter(isDay).sort().slice(-MAX_DAYS)) {
                const v = raw[day];
                if (typeof v === 'string' && v.length === 2 && okFood(v[0]) && okToy(v[1]) && v !== BLANK + BLANK) out[day] = v;
            }
            return out;
        };
        const cleanFixed = (raw) => {
            if (!isObject(raw)) return null;
            const out = {};
            if (BODIES.includes(raw.t)) out.t = raw.t;
            if (SKILLS.includes(raw.s)) out.s = raw.s;
            if (Number.isInteger(raw.n) && raw.n > 0) out.n = Math.min(MAX_N, raw.n);
            const seen = HALVES.filter(half => out[half] && String(raw.o || '').includes(half)).join('');
            if (seen) out.o = seen;
            return out.t || out.s ? out : null;
        };
        const put = (c, vy, vc) => {
            if (vy) c.vy = vy; else delete c.vy;
            if (vc && Object.keys(vc).length && !(vy && vy.t && vy.s)) c.vc = vc; else delete c.vc;
        };
        const cleanVychova = (raw, out) => { if (out.hatched) put(out, cleanFixed(raw.vy), cleanLog(raw.vc)); };

        // Dvě zařízení: dny sjednocené (co se tvor naučil, má přednost před ničím, dvě různé věci ten samý den = ta dřív v abecedě, ať je
        // výsledek všude stejný). Ustálená výchova: víckrát zvolená znovu vyhraje celá. Stejněkrát zvolená znovu na obou: jedna z nich celá, ať
        // z nich nevznikne třetí, kterou nikdo nevybral. Jinak každá polovina, která už je.
        const better = (a, b) => { const rank = (ch) => (ch === BLANK ? 2 : ch === NONE ? 1 : 0); return rank(a) - rank(b) || (a < b ? -1 : 1); };
        const first = (a, b) => (better(a, b) <= 0 ? a : b);
        const one = (a, b) => (a && b ? (a < b ? a : b) : a || b);
        const mergeVychova = (x, y, out) => {
            if (!out.hatched) return;
            const [a, b] = [x.vy || {}, y.vy || {}];
            const whole = (v) => `${v.t || '~'}${v.s || '~'}`;
            const top = (a.n || 0) !== (b.n || 0) ? ((a.n || 0) > (b.n || 0) ? a : b)
                : { ...(a.n ? (whole(a) <= whole(b) ? a : b) : { t: one(a.t, b.t), s: one(a.s, b.s) }), o: `${a.o || ''}${b.o || ''}` };
            const log = { ...(x.vc || {}) };
            for (const [day, v] of Object.entries(y.vc || {})) log[day] = log[day] ? first(log[day][0], v[0]) + first(log[day][1], v[1]) : v;
            put(out, cleanFixed(top), cleanLog(log));
        };
        const shiftVychova = (c, shift) => { if (c.vc) c.vc = Object.fromEntries(Object.entries(c.vc).map(([day, v]) => [shift(day), v])); };

        // První krmení a první hraní dne (nest.js care). Vrací, co se tvor naučil: { t } nebo { s }, jinak null
        const noteVychova = (c, need, itemId, today) => {
            const food = need === 'hlad';
            if (!c.hatched || bezVychovy(c) || !(food || need === 'nalada')) return null;
            const phase = phaseOf(c);
            if (phase >= (food ? BODY_PHASE : SKILL_PHASE) || (c.vy && c.vy[food ? 't' : 's'])) return null;
            const was = (c.vc && c.vc[today]) || BLANK + BLANK;
            const got = (food ? FOOD_BODY : TOY_SKILL)[itemId] || NONE;
            if (pickOf(was, food ? 0 : 1) !== BLANK) return null;
            c.vc = { ...(c.vc || {}), [today]: food ? got + was[1] : was[0] + got };
            return got === NONE ? null : food ? { t: got } : { s: got };
        };

        // Co předmět tvora naučí teď: { t } nebo { s } (štítek na kartě), null = nic (kulička, výchova už je ustálená, vejce)
        const itemTeaches = (c, itemId) => {
            const t = FOOD_BODY[itemId];
            const s = TOY_SKILL[itemId];
            if (!c || !c.hatched || bezVychovy(c) || (!t && !s) || phaseOf(c) >= (t ? BODY_PHASE : SKILL_PHASE) || (c.vy && c.vy[t ? 't' : 's'])) return null;
            return t ? { t } : { s };
        };

        // Kolik dnů které volby a co vede (při shodě poslední den)
        const countOf = (c, pos, ids) => {
            const n = Object.fromEntries(ids.map(id => [id, 0]));
            const last = {};
            let noted = false;
            for (const day of Object.keys(c.vc || {}).sort()) {
                const ch = c.vc[day][pos];
                if (ch !== BLANK) noted = true;
                if (ch in n) { n[ch]++; last[ch] = day; }
            }
            const lead = ids.filter(id => n[id]).sort((a, b) => n[b] - n[a] || (last[a] > last[b] ? -1 : 1))[0] || '';
            return { n, lead, noted };
        };
        // Útok nebo výdrž, když má jedna strana aspoň dvě třetiny dnů, jinak obojí ('' = žádné takové jídlo ještě nebylo)
        const bodyCount = (c) => {
            const { n, noted } = countOf(c, 0, FOOD_KINDS);
            return { n, noted, lead: !(n.a + n.h) ? '' : n.a >= 2 * n.h ? 'a' : n.h >= 2 * n.a ? 'h' : EVEN };
        };
        const skillCount = (c) => countOf(c, 1, SKILLS);
        // Podle povahy. Dokud se povaha neukázala (holátko), není co říct: ''
        const skillByNature = (c, id) => { const pers = persOf(c, id); return pers ? PERS_SKILL[pers] || 'p' : ''; };

        // Ustálení (settle): co už je v téhle fázi hotové a má zápis. Bez zápisu čeká na volbu hráče (vychovaWaits)
        const settleVychova = (state, today, events) => {
            for (const [id, c] of Object.entries(state.c)) {
                if (!c.hatched || !c.vc || bezVychovy(c)) continue;
                const phase = phaseOf(c);
                const vy = { ...(c.vy || {}) };
                const body = bodyCount(c);
                const skill = skillCount(c);
                if (phase >= BODY_PHASE && !vy.t && body.noted) { vy.t = body.lead || 'h'; events.push({ kind: 'vychova', id, t: vy.t }); }
                if (phase >= SKILL_PHASE && !vy.s && skill.noted) { vy.s = skill.lead || skillByNature(c, id); events.push({ kind: 'vychova', id, s: vy.s }); }
                put(c, vy.t || vy.s ? vy : null, c.vc);
            }
        };

        // Co čeká na volbu hráče: { t, s } (tvor vyrostlý před tímhle pravidlem nebo od někoho se starší verzí)
        const vychovaWaits = (c) => {
            if (!c || !c.hatched || c.w === 'memory' || bezVychovy(c)) return { t: false, s: false };
            const phase = phaseOf(c);
            const vy = c.vy || {};
            return { t: phase >= BODY_PHASE && !vy.t && !bodyCount(c).noted, s: phase >= SKILL_PHASE && !vy.s && !skillCount(c).noted };
        };
        const vychovaWaiting = (state) => Object.keys((state && state.c) || {}).filter(id => { const w = vychovaWaits(state.c[id]); return w.t || w.s; });

        // Výchova tvora pro obrazovky a duel. t a s = co platí teď (ustálené, nebo co zatím vede), tFix a sFix = už se nezmění,
        // tWait a sWait = čeká na volbu hráče, body a skill = kolik dnů čeho, leftBody a leftSkill = kolik dnů růstu zbývá do ustálení,
        // nature = schopnost je zatím jen podle povahy (s = '', dokud se povaha neukázala)
        const vychovaOf = (c, id) => {
            if (!c || !c.hatched || bezVychovy(c)) return null;
            const phase = phaseOf(c);
            const vy = c.vy || {};
            const body = bodyCount(c);
            const skill = skillCount(c);
            const wait = vychovaWaits(c);
            const grow = growOf(c.sp);
            return {
                phase, t: vy.t || body.lead || 'h', s: vy.s || skill.lead || skillByNature(c, id), tFix: Boolean(vy.t), sFix: Boolean(vy.s), tWait: wait.t, sWait: wait.s,
                body: body.n, skill: skill.n, nature: !vy.s && !skill.lead,
                leftBody: Math.max(0, grow[BODY_PHASE] - growth(c)), leftSkill: Math.max(0, grow[SKILL_PHASE] - growth(c)), n: vy.n || 0
            };
        };
        // Do duelu: útok nebo výdrž od dospívání, schopnost v dospělosti ('' = ještě nemá)
        const duelVychova = (c, id) => {
            const v = vychovaOf(c, id);
            return { t: v && v.phase >= BODY_PHASE ? v.t : '', s: v && v.phase >= SKILL_PHASE ? v.s : '' };
        };

        // Volba hráče u tvora, o kterém péče rozhodnout nemohla. Jen to, co opravdu čeká, a jen jednou
        const chooseVychova = (input, id, choice) => {
            const state = clone(input);
            const c = state.c[id];
            const wait = vychovaWaits(c);
            if (!wait.t && !wait.s) return fail(input, 'Výchova už je hotová.');
            const { t, s } = choice || {};
            if ((wait.t && !BODIES.includes(t)) || (wait.s && !SKILLS.includes(s))) return fail(input, PICK_BOTH);
            put(c, { ...(c.vy || {}), ...(wait.t ? { t } : {}), ...(wait.s ? { s } : {}) }, c.vc);
            return { state, ok: true, id };
        };
        // Oznámení, že se výchova ustálila: { t, s } = co hráč ještě neviděl ('' = nic nového). Obrazovka, která ho ukáže, zavolá
        // seeVychova (volba hráče se oznamovat nemusí, zavolá ho hned po ní nest-vychova-ui.js)
        const vychovaNews = (c) => {
            const vy = c && c.hatched && c.w !== 'memory' && c.vy ? c.vy : {};
            const fresh = (half) => (vy[half] && !String(vy.o || '').includes(half) ? vy[half] : '');
            return { t: fresh('t'), s: fresh('s') };
        };
        const seeVychova = (input, id) => {
            const news = vychovaNews(input.c[id]);
            if (!news.t && !news.s) return { state: input, ok: false };
            const state = clone(input);
            state.c[id].vy = cleanFixed({ ...state.c[id].vy, o: HALVES.join('') });
            return { state, ok: true };
        };

        // Bylinka zapomnění (oddíl 138): dospělému s ustálenou výchovou se výchova vybere znovu, kolikrát hráč chce, pokaždé za jednu Bylinku.
        // forgetInfo = co obrazovka potřebuje vědět: null (nedospělý, vzpomínka, výchova ještě není hotová), jinak { t, s, n, have } (co umí
        // teď, kolikrát už se vybíralo znovu a kolik Bylinek hráč má).
        // forgetVychova se volá až s hotovou volbou { t, s }: teprve tím se Bylinka spotřebuje. Kdo okno zavře dřív, o nic nepřijde
        const forgetInfo = (state, id) => {
            const c = state && state.c[id];
            if (!c || !c.hatched || c.w === 'memory' || phaseOf(c) < SKILL_PHASE || !(c.vy && c.vy.t && c.vy.s)) return null;
            return { t: c.vy.t, s: c.vy.s, n: c.vy.n || 0, have: balance(state).items[FORGET_ITEM] || 0 };
        };
        const forgetVychova = (input, id, choice) => {
            const info = forgetInfo(input, id);
            if (!info) return fail(input, 'Bylinka zapomnění je jen pro dospělého tvora s hotovou výchovou.');
            if (!info.have) return fail(input, 'Bylinku zapomnění nemáš. Koupíš ji v Tržnici v Lékárně.');
            const { t, s } = choice || {};
            if (!BODIES.includes(t) || !SKILLS.includes(s)) return fail(input, PICK_BOTH);
            if (t === info.t && s === info.s) return fail(input, 'Tohle už umí. Vyber něco jiného, nebo si Bylinku nech.');
            const state = clone(input);
            useItem(state, FORGET_ITEM);
            // o = volbu hráč zná, obrazovka ji nemá oznamovat jako novinku (nest-vychova-ui.js)
            put(state.c[id], cleanFixed({ t, s, n: Math.min(MAX_N, info.n + 1), o: 'ts' }), null);
            return { state, ok: true, id };
        };
        // Vývojářský režim: návrat do mladší fáze výchovu zase otevře
        const reopenVychova = (c) => {
            const phase = c.hatched ? phaseOf(c) : 0;
            const vy = { ...(c.vy || {}) };
            if (phase < BODY_PHASE) delete vy.t;
            if (phase < SKILL_PHASE) delete vy.s;
            put(c, cleanFixed(vy), phase ? c.vc : null);
        };
        return { chooseVychova, cleanVychova, duelVychova, forgetInfo, forgetVychova, itemTeaches, mergeVychova, noteVychova, reopenVychova, seeVychova, settleVychova, shiftVychova, vychovaNews, vychovaOf, vychovaWaiting, vychovaWaits };
    };
    return { create, FORGET_ITEM, BODIES, BODY_INFO, BODY_PHASE, FOOD_BODY, PERS_SKILL, SKILL_INFO, SKILL_PHASE, SKILLS, TOY_SKILL };
});
