// Hnízdo: malé okno s vysvětlením jedné schopnosti tvora (docs/sovicka/45-prani-13-12.md, přání hráče 13. 12. 2026). V profilu tvora
// na záložce Schopnosti (nest-profile.js) jde klepnout na kartu vlastnosti (Moudrost, Odvaha, Hravost, Pouto) i na Talent; okno řekne
// stručně a přesně, co dělat, aby rostla: jak roste, jak často, kde je teď, co dnes, k čemu je a další krok. Vše z konstant a logiky
// nest.js (SPARK_COST, TRAIT_MAX, TRAITS_CAP, POUTO_EVERY, POUTO_CARE, ACT_POINTS, ROLE_SPARK_DAYS, sparkCounts, traitsFrom,
// skillsView, careToday, TALENTS, TALENT_EVERY, TALENT_FROM), žádné vymyšlené hodnoty. Slovo „jiskra“ hráč nezná: tady je to dílek
// pírka (pírko se v okně Schopnosti vybarvuje po šestinách). Jen skládání textů a HTML bez stavu a bez DOMu; okno otevírá
// nest-sbirka-ui.js (openSkill) a hlásí ho jako krok pro Zpět v telefonu. Bez inline stylů (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestSchopnostUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const node = typeof module === 'object' && module.exports;
    const Nest = node ? require('./nest.js') : root.MudrlantNest;
    const Skills = node ? require('./nest-skills.js') : root.MudrlantNestSkills;
    const TalentUi = node ? require('./nest-talent-ui.js') : root.MudrlantNestTalentUi;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const fem = (c, f, m) => (Nest.isMasc(c) ? m : f);
    const pirka = (n) => plural(n, 'pírko', 'pírka', 'pírek');
    const num = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
    const WHATS = ['m', 'o', 'h', 'p', 'talent'];
    // Hry, které vlastnosti dávají body dne (oddíl 23); body z nest.js actScores a ACT_POINTS
    const GAMES = {
        m: 'správné odpovědi v Kvízu dne, Dnešních otázkách, tréninku a Učení',
        o: 'dohrané soutěže: Bleskovka, Přežití, Boss týdne, výzva, turnaj, Dobývání, Půlnoční výzva',
        h: 'minihra dne (Řetězovka, Skládačka, Řazení dne, Tajemná otázka) a hraní s tvorem'
    };
    const NEXT = {
        m: 'Zahraj Kvíz dne nebo trénink a dokonči péči v hnízdě.',
        o: 'Dohraj Bleskovku nebo Přežití a dokonči péči v hnízdě.',
        h: 'Zahraj minihru dne a dokonči péči v hnízdě.'
    };
    // K čemu je vlastnost (reakce na pohlazení, petReaction; Pouto zvedá talent)
    const MEANS = {
        m: (c) => `Od 4 pírek občas řekne naučenou větu, když ${fem(c, 'ji', 'ho')} pohladíš.`,
        o: () => 'Od 4 pírek se při pohlazení víc čepýří a houká.',
        h: () => 'Od 4 pírek při pohlazení víc tančí a točí piruetky.',
        p: (c) => `Zvedá talent: ${Nest.TALENT_FROM[2]} pírka ★★, ${Nest.TALENT_FROM[3]} pírek ★★★. Od 4 pírek ${fem(c, 'ji', 'ho')} pohlazení tak brzy neotráví.`
    };
    // Body dne za hru: správná odpověď půl bodu, dohraná soutěž, minihra, hraní s tvorem (ACT_POINTS)
    const pointsLine = () => {
        const o = Nest.actScores({ o: 1 }).o;
        return `Správná odpověď ½, dohraná soutěž ${o}, minihra ${Nest.ACT_POINTS.minihra[1]}, hraní s tvorem ${Nest.ACT_POINTS.hracka[1]}. Ze hry roste denně jen jedna vlastnost, ta s nejvíc body.`;
    };
    const careLine = () => {
        const p = Nest.ACT_POINTS;
        return `Aspoň ${Nest.POUTO_CARE} body za den: mazlení (podrž prst) ${p.mazleni[1]}, lék ${p.lek[1]}, oblíbené jídlo ${p.jidlo[1]}, uspání pro radost ${p.spanek[1]}, první péče dne ${p.pece[1]}.`;
    };
    // Proč vlastnost neroste (traitProgress vrátil null): stejná pravidla jako nest.js traitProgress
    const stuckWhy = (state, c, id, today, t, traits) => {
        const adult = Nest.isAdult(c);
        if (adult && t === 'p') return 'Pouto dospělého už neroste.';
        if (traits[t] >= Nest.TRAIT_MAX) return `Má plných ${Nest.TRAIT_MAX} pírek.`;
        if (Nest.TRAITS.reduce((s, x) => s + traits[x], 0) >= Nest.TRAITS_CAP) return `Všechny vlastnosti mají dohromady nejvýš ${Nest.TRAITS_CAP} pírek, víc už nepřibude.`;
        const role = c.w === 'forest' && (Nest.partnerId(state) === id || Nest.guardianId(state) === id);
        if (adult && !role) return 'Teď neroste.';
        return 'Pírka drží z dřívějška, nové dílky se zatím dopočítávají.';
    };

    // Data okna: { what, title, name, rows: [{ k, icon, label, text }] }, null = nic k vysvětlení (vejce, tvor bez talentu)
    const info = (state, id, today, what) => {
        const c = state && state.c && state.c[id];
        if (!c || !c.hatched || !WHATS.includes(what)) return null;
        const sk = Nest.skillsView(state, id, today);
        if (!sk) return null;
        return what === 'talent' ? talentInfo(state, c, id, today, sk) : traitInfo(state, c, id, today, sk, what);
    };
    const traitInfo = (state, c, id, today, sk, t) => {
        const name = Nest.TRAIT_INFO[t].name;
        const adult = Nest.isAdult(c);
        const role = c.w === 'forest' && (sk.partner || sk.guardian);
        const prog = sk.progress ? sk.progress[t] : null;
        const n = sk.traits[t];
        const rows = [];
        const row = (k, icon, label, text) => { if (text) rows.push({ k, icon, label, text }); };
        const ho = fem(c, 'ji', 'ho');
        // Jak roste a jak často
        if (adult && t === 'p') row('how', 'sprout', 'Jak roste', 'Pouto dospělého už neroste. Roste jen u mláděte z péče.');
        else if (adult && !role) row('how', 'sprout', 'Jak roste', `${fem(c, 'Dospělá', 'Dospělý')} roste jen jako parťák nebo strážce v lese, nejvýš o dílek pírka za ${Nest.ROLE_SPARK_DAYS} dní.`);
        else if (adult) row('how', 'sprout', 'Jak roste', `Jako ${sk.partner ? 'parťák' : 'strážce'} dostane dílek pírka nejvýš jednou za ${Nest.ROLE_SPARK_DAYS} dní, v den, kdy hraješ. ${name} roste, když nejvíc bodů dají ${GAMES[t]}.`);
        else if (t === 'p') row('how', 'sprout', 'Jak roste', `Dílek pírka za každý ${Nest.POUTO_EVERY}. den s hotovou péčí, nebo hned za den s velkou péčí.`);
        else row('how', 'sprout', 'Jak roste', `Dílek pírka za den s hotovou péčí, kdy nejvíc bodů dají ${GAMES[t]}.`);
        if (!(adult && (t === 'p' || !role))) row('often', 'calendar', t === 'p' ? 'Velká péče' : 'Body dne', t === 'p' ? careLine() : pointsLine());
        // Kde je teď: pírka, dílky do dalšího, povaha
        const own = Nest.PERS_TRAIT[(Nest.personality(c, id) || {}).id] === t ? Nest.personality(c, id) : null;
        const now = prog === null
            ? `${pirka(n)}. ${stuckWhy(state, c, id, today, t, sk.traits)}`
            : `${pirka(n)} a ${prog} z ${Nest.SPARK_COST} dílků k dalšímu. ${Nest.SPARK_COST} dílků dá pírko, nejvýš ${Nest.TRAIT_MAX}.`;
        row('now', 'feather', 'Teď', `${now}${own ? ` Povaha ${own.name.toLowerCase()} přidává 1 pírko.` : ''}`);
        // Dnes (jen mládě, kterému vlastnost roste): co vede v bodech dne a jestli je péče hotová
        if (!adult && prog !== null) {
            const done = (c.grown || []).includes(today);
            const care = done ? 'Péče je hotová.' : 'Péče ještě není hotová.';
            if (t === 'p') {
                const pts = sk.care ? sk.care.points : Math.min(Nest.POUTO_CARE, (((state.act || {})[today] || {}).p) || 0);
                const grows = (sk.spark || '').includes('p');
                row('today', 'heart', 'Dnes', `Péče ${pts} ze ${Nest.POUTO_CARE} bodů. ${grows ? 'Pouto dnes poroste.' : `Do velké péče chybí ${plural(Nest.POUTO_CARE - pts, 'bod', 'body', 'bodů')}.`}`);
            } else {
                const s = Nest.actScores(((state.act || {})[today]) || {});
                const lead = ['m', 'o', 'h'].filter(x => s[x] > 0).sort((a, b) => s[b] - s[a])[0];
                const leads = (sk.spark || '').replace('p', '');
                const text = !lead ? 'Dnes se ještě nehrálo.'
                    : leads === t ? `Zatím vede ${name} (${num(s[t])} b.). ${care}`
                        : `Zatím vede ${Nest.TRAIT_INFO[leads || lead].name} (${num(s[leads || lead])} b.), ${name} má ${num(s[t])} b.`;
                row('today', 'sun', 'Dnes', text);
            }
        }
        row('means', 'sparkles', 'K čemu', MEANS[t](c));
        // Další krok
        let next = '';
        if (adult && t === 'p') next = '';
        else if (prog === null) next = adult && !role ? (c.w === 'forest' ? `Vyber ${ho} za parťáka nebo strážce.` : `Pošli ${ho} do lesa a vyber za parťáka nebo strážce.`) : '';
        else if (t === 'p') next = sk.care && !sk.care.big ? TalentUi.careTip(c, sk.care, today) : 'Dokonči péči v hnízdě.';
        else next = adult ? NEXT[t].replace(' a dokonči péči v hnízdě', '') : NEXT[t];
        row('next', 'footprints', 'Další krok', next);
        return { what: t, title: name, name, n, prog, rows };
    };
    const talentInfo = (state, c, id, today, sk) => {
        const tal = sk.talent;
        const t = Nest.TALENTS[c.sp];
        if (!tal || !t) return null;
        const adult = Nest.isAdult(c);
        const ho = fem(c, 'ji', 'ho');
        const pouto = sk.traits.p;
        const fixed = Boolean(t.every || t.egg);
        const rows = [];
        const row = (k, icon, label, text) => { if (text) rows.push({ k, icon, label, text }); };
        row('does', 'sparkles', 'Co dělá', t.text);
        row('when', 'shield', 'Kdy', t.egg ? 'Jen jako dospělý strážce hnízda, když je doma vejce. Dárek přijde do zásoby.'
            : 'Jen jako dospělý strážce hnízda, když je doma mládě nebo vejce. Dárek přijde do zásoby.');
        const every = Nest.TALENT_EVERY;
        row('how', 'sprout', 'Jak roste', fixed
            ? `Hvězdičky rostou s Poutem (${Nest.TALENT_FROM[2]} pírka ★★, ${Nest.TALENT_FROM[3]} pírek ★★★). Dárek nosí pevně ${Nest.rhythmText(t, tal.stars)}.`
            : `Hvězdičky rostou s Poutem: ${Nest.TALENT_FROM[2]} pírka ★★, ${Nest.TALENT_FROM[3]} pírek ★★★. Dárek ★ za ${every[1]} dní, ★★ za ${every[2]}, ★★★ za ${every[3]}.`);
        const goal = tal.stars < 3 ? Nest.TALENT_FROM[tal.stars + 1] : 0;
        const nowText = tal.stars >= 3 ? `Pouto ${pirka(pouto)}: nejvyšší úroveň.`
            : adult ? `Pouto ${pirka(pouto)}. Pouto dospělého už neroste, hvězdičky zůstanou.`
                : `Pouto ${pirka(pouto)}, do ${'★'.repeat(tal.stars + 1)} chybí ${pirka(goal - pouto)}.`;
        row('now', 'star', 'Teď', `${nowText} ${tal.line || ''}`.trim());
        let next = '';
        if (!adult) next = tal.stars < 3 && sk.care ? `${sk.care.big ? 'Dokonči péči v hnízdě.' : TalentUi.careTip(c, sk.care, today)} Pouto pak poroste.` : `Až dospěje, vyber ${ho} za strážce hnízda.`;
        else if (sk.guardian) next = `Hlídá hnízdo. Dárek najdeš v Zásobě.`;
        else next = c.w === 'forest' ? `Vyber ${ho} za strážce hnízda.` : `Pošli ${ho} do lesa a vyber za strážce hnízda.`;
        row('next', 'footprints', 'Další krok', next);
        return { what: 'talent', title: 'Talent', name: tal.name, n: tal.stars, prog: tal.next, rows };
    };

    // Tělo okna: hlavička s ikonou a pírky (hvězdičkami), řádky vysvětlení a Zpět do profilu (data-x-back: Zpět v telefonu i křížek)
    const html = (state, id, today, what, btnSoft = '') => {
        const v = info(state, id, today, what);
        if (!v) return '';
        const head = what === 'talent'
            ? `<span class="hn-trait hn-trait-p flex h-8 w-8 shrink-0 items-center justify-center rounded-full" aria-hidden="true"><i data-lucide="paw-print" class="h-[58%] w-[58%]"></i></span><b class="hn-ink min-w-0 flex-1 text-[14px] font-black leading-tight">${esc(v.name)}</b>${TalentUi.talentStars(v.n, v.prog)}`
            : `${Skills.traitIcon(what, 'h-8 w-8')}<b class="hn-ink min-w-0 flex-1 text-[14px] font-black leading-tight">${esc(v.name)}</b>${Skills.pips(v.n, 'h-4 w-4', v.prog, v.name)}`;
        const rows = v.rows.map(r => `<div data-skill-row="${r.k}" class="flex items-start gap-2">
                <i data-lucide="${r.icon}" class="hn-accent mt-0.5 h-4 w-4 shrink-0" aria-hidden="true"></i>
                <p class="min-w-0 flex-1 text-[12.5px] leading-snug"><b class="hn-ink font-black">${esc(r.label)}:</b> <span class="hn-ink-2 font-semibold">${esc(r.text)}</span></p>
            </div>`).join('');
        return `<div data-skill-detail="${esc(what)}" class="flex flex-col gap-2">
            <div class="hn-panel flex items-center gap-2 rounded-xl px-2.5 py-1.5">${head}</div>
            <div class="flex flex-col gap-1.5 px-0.5">${rows}</div>
            <button type="button" data-skill-back data-x-back class="${esc(btnSoft)} w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>
        </div>`;
    };
    const titleOf = (what) => (what === 'talent' ? 'Talent' : Nest.TRAIT_INFO[what] ? Nest.TRAIT_INFO[what].name : '');
    return { WHATS, info, html, titleOf, pointsLine, careLine };
});
