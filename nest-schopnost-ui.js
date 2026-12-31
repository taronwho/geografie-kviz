// Hnízdo: malé okno s vysvětlením jedné schopnosti tvora (docs/sovicka/45-prani-13-12.md, přání hráče 13. 12. 2026). V profilu tvora
// na záložce Schopnosti (nest-profile.js) jde klepnout na kartu vlastnosti (Moudrost, Odvaha, Hravost, Pouto) i na Talent; okno řekne
// jednoduše a bez bodů nejvýš ve třech řádcích: jak roste (jedna věta, co hrát nebo jak pečovat), jak je na tom teď (slovy, pírka ukáže
// grafika; případně že dnes roste právě tahle) a k čemu je. Pravidla z nest.js (SPARK_COST, TRAIT_MAX, TRAITS_CAP, skillsView, TALENTS,
// TALENT_FROM), žádné vymyšlené hodnoty. Jen skládání textů a HTML bez stavu a bez DOMu; okno otevírá nest-sbirka-ui.js (openSkill)
// a hlásí ho jako krok pro Zpět v telefonu. Bez inline stylů (CSP).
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
    const WHATS = ['m', 'o', 'h', 'p', 'talent'];
    // Čím vlastnost roste, bez čísel (body dne z nest.js actScores: m správné odpovědi, o dohrané soutěže, h minihry a hraní s tvorem)
    const GROW = {
        m: () => 'hraješ kvízy nebo trénink',
        o: () => 'hraješ Bleskovku nebo Přežití',
        h: (c) => `hraješ minihry nebo si s ${fem(c, 'ní', 'ním')} hraješ`
    };
    // K čemu je vlastnost (Moudrost: rada parťáka v tréninku a pomoc mimo obor od 4 pírek, oddíl 47; Odvaha a Hravost: práce strážce
    // a nálezy hravých sov v lese, oddíl 47; Pouto zvedá talent a pár potřebuje Pouto PAIR_POUTO)
    const MEANS = {
        m: () => 'Jako parťák ti v tréninku poradí. Od 4 pírek i mimo svůj obor.',
        // Oddíl 47: Odvaha a Hravost podle počtu pírek n (statečný a hravý strážce, hravé sovy v lese; nest-strazce.js)
        o: (c, n = 1) => (n >= 5 ? 'Jako strážce zažene parazity, hlídá nepořádek a oddálí nemoc o den.'
            : n >= 3 ? 'Jako strážce zažene parazity a hlídá nepořádek, s 5 pírky oddálí i nemoc.' : 'Od 3 pírek jako strážce zažene parazity a hlídá nepořádek.'),
        h: (c, n = 1) => (n >= 5 ? 'Jako strážce si každý třetí den hraje s mládětem a venku občas něco najde.'
            : n >= 3 ? 'Jako strážce si jednou za týden hraje s mládětem a venku občas něco najde.' : 'Od 3 pírek si jako strážce hraje s mládětem a venku občas něco najde.'),
        p: () => 'Zvedá Talent a je potřeba k párování.'
    };
    // Postup k dalšímu pírku slovy (dílky z SPARK_COST se hráči neukazují, pírko se vybarvuje po šestinách)
    const progressText = (prog) => (prog * 3 < Nest.SPARK_COST ? 'Další pírko se teprve začíná plnit.'
        : prog * 3 < Nest.SPARK_COST * 2 ? 'Další pírko je zhruba z půlky.' : 'Do dalšího pírka zbývá kousek.');
    // Proč vlastnost neroste (traitProgress vrátil null): stejná pravidla jako nest.js traitProgress
    const stuckText = (c, t, traits) => {
        if (traits[t] >= Nest.TRAIT_MAX) return 'Má plný počet pírek.';
        if (Nest.isAdult(c) && t === 'p') return 'Pírka zůstanou, jak jsou.';
        if (Nest.TRAITS.reduce((s, x) => s + traits[x], 0) - Nest.poutoExtra(c) >= Nest.TRAITS_CAP) return 'Víc pírek už nepřibude.';
        return 'Teď neroste.';
    };

    const ADULT_BOND = 'Dospělému tvorovi Pouto roste, jen když je tvůj parťák.';

    // Data okna: { what, title, name, rows: [{ k, icon, label, text }] }, null = nic k vysvětlení (vejce, tvor bez talentu)
    const info = (state, id, today, what) => {
        const c = state && state.c && state.c[id];
        if (!c || !c.hatched || !WHATS.includes(what)) return null;
        const sk = Nest.skillsView(state, id, today);
        if (!sk) return null;
        return what === 'talent' ? talentInfo(state, c, id, today, sk) : traitInfo(state, c, id, today, sk, what);
    };
    // Nejvýš tři řádky: Jak roste (jedna věta bez čísel, i s výzvou), Teď (postup slovy, případně že dnes roste), K čemu
    const traitInfo = (state, c, id, today, sk, t) => {
        const name = Nest.TRAIT_INFO[t].name;
        const adult = Nest.isAdult(c);
        const role = c.w === 'forest' && (sk.partner || sk.guardian);
        const prog = sk.progress ? sk.progress[t] : null;
        const n = sk.traits[t];
        const rows = [];
        const row = (k, icon, label, text) => { if (text) rows.push({ k, icon, label, text }); };
        const care = `staráš se o ${fem(c, 'ni', 'něj')}`;
        // Pouto dospělého: jen parťákovi, za jakékoli hraní nejvýš jednou za 7 dní (nest-pouto.js)
        const bond = t === 'p' ? Nest.poutoNext(state, id, today) : null;
        let how;
        if (bond) how = 'Parťákovi roste, když si zahraješ cokoli. Nejvýš jednou za týden.';
        else if (adult && t === 'p') how = ADULT_BOND;
        else if (adult && role) how = `Jako ${sk.partner ? 'parťák' : 'strážce'} roste pomalu, když ${GROW[t](c)}.`;
        // Moudrost dospělého bez role roste učením v Sovím lese (oddíl 47, Nest.learnGrows)
        else if (adult && t === 'm' && Nest.learnGrows(c)) how = `Roste, když se s ${fem(c, 'ní', 'ním')} učíš (Učit se v profilu).`;
        else if (adult && t === 'm') how = `Roste ${Nest.krajWord(c.sp, 'kde')}, když se s ${fem(c, 'ní', 'ním')} učíš.`;
        else if (adult) how = `${fem(c, 'Dospělá', 'Dospělý')} roste už jen jako parťák nebo strážce.`;
        else if (t === 'p') how = `Roste, když se s ${fem(c, 'ní', 'ním')} mazlíš a ${care}.`;
        else how = `Roste, když ${GROW[t](c)} a ${care}.`;
        row('how', 'sprout', 'Jak roste', how);
        // Dnes roste právě tahle (jen mládě): jiskra dne patří této vlastnosti; bez hotové péče poroste až po ní
        let note = '';
        if (!adult && prog !== null) {
            const spark = sk.spark || '';
            const leads = t === 'p' ? spark.includes('p') : spark.replace('p', '') === t;
            if (leads) note = (c.grown || []).includes(today) ? ' Dnes roste právě tahle.' : ' Dnes poroste, až dokončíš péči.';
        }
        row('now', 'feather', 'Teď', `${prog === null ? stuckText(c, t, sk.traits) : progressText(prog)}${note}${bond ? ` ${TalentUi.poutoWhen(bond)}` : ''}`);
        row('means', 'sparkles', 'K čemu', MEANS[t](c, n));
        return { what: t, title: name, name, n, prog, rows };
    };
    // Talent: Co dělá, Jak roste (s Poutem, i s výzvou), Teď (kolik Pouta chybí k další hvězdičce)
    const talentInfo = (state, c, id, today, sk) => {
        const tal = sk.talent;
        const t = Nest.TALENTS[c.sp];
        if (!tal || !t) return null;
        const adult = Nest.isAdult(c);
        const pouto = sk.traits.p;
        const fixed = Boolean(t.every || t.egg);
        const bond = Nest.poutoNext(state, id, today);
        const rows = [];
        const row = (k, icon, label, text) => { if (text) rows.push({ k, icon, label, text }); };
        row('does', 'sparkles', 'Co dělá', `${t.text} Jen jako strážce hnízda${t.egg ? ', když je doma vejce' : ''}.`);
        row('how', 'sprout', 'Jak roste', bond ? 'Roste s Poutem. Parťákovi Pouto roste, když si zahraješ cokoli.'
            : adult ? `Roste s Poutem. ${ADULT_BOND}`
            : `Roste s Poutem, když se s ${fem(c, 'ní', 'ním')} mazlíš a staráš se o ${fem(c, 'ni', 'něj')}.`);
        const goal = tal.stars < 3 ? Nest.TALENT_FROM[tal.stars + 1] : 0;
        const now = tal.stars >= 3 ? 'Má nejvyšší úroveň.'
            : adult && !bond ? 'Hvězdičky zůstanou, jak jsou.'
                : `Do další hvězdičky chybí ${goal - pouto === 1 ? 'pírko' : pirka(goal - pouto)} Pouta.${fixed ? '' : ' Víc hvězdiček, častější dárek.'}`;
        row('now', 'star', 'Teď', now);
        return { what: 'talent', title: 'Talent', name: tal.name, n: tal.stars, prog: tal.next, rows };
    };

    // Tělo okna: hlavička s ikonou a pírky (hvězdičkami), řádky vysvětlení a Zpět do profilu (data-x-back: Zpět v telefonu i křížek)
    // extra = další řádky { k, icon, label, text } (V duelu, nest-duel-ui.js)
    // Malované ikony jsou stejné jako v profilu tvora (nest-profile.js)
    const ICON = { m: 'moudrost', o: 'odvaha', h: 'hravost', p: 'pouto' };
    const art = (name) => `<img src="icons/hnizdo/ikona-${name}.webp" alt="" class="h-8 w-8 shrink-0 object-contain" draggable="false">`;
    const html = (state, id, today, what, btnSoft = '', extra = []) => {
        const v = info(state, id, today, what);
        if (!v) return '';
        const head = what === 'talent'
            ? `${art('talent')}<b class="hn-ink min-w-0 flex-1 text-[14px] font-black leading-tight">${esc(v.name)}</b>${TalentUi.talentStars(v.n, v.prog)}`
            : `${art(ICON[what])}<b class="hn-ink min-w-0 flex-1 text-[14px] font-black leading-tight">${esc(v.name)}</b>${Skills.pips(v.n, 'h-4 w-4', v.prog, v.name)}`;
        const rows = [...v.rows, ...extra].map(r => `<div data-skill-row="${r.k}" class="flex items-start gap-2">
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
    return { WHATS, info, html, titleOf };
});
