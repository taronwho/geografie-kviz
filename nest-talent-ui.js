// Hnízdo: talent a péče, které jdou vidět (docs/sovicka/23-schopnosti-a-karta.md, přání hráče 9. 12. 2026). Jen skládání HTML a textů
// bez stavu a bez DOMu, logiku má nest-talent.js (Nest.talentView, Nest.careToday). Okno Schopnosti (nest-profile.js) odsud bere
// hvězdičky talentu s rozpracovanou další hvězdičkou, větu „Jako strážce by nosil…“ a řádek Dnešní péče s radou; péče v hnízdě
// (nest-pece-ui.js) oznámení „Talent zesílil“ a bublinu „Podrž na mně prst.“ (jen ze začátku: nejvýš jednou denně, nejvýš PET_TIP_DAYS
// dní a nikdy po prvním mazlení podržením; místní záznam PET_TIP_KEY, čte a zapisuje se přes deps.readJson/writeJson s try/catch).
// Bez inline stylů (CSP style-src 'self'): rozpracovaná hvězdička je ořez třídou .hn-star-fill-1 až -11 v src/input.css.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestTalentUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const fem = (c, f, m) => (Nest.isMasc(c) ? m : f);
    const starWord = (n) => (n === 1 ? 'hvězdička' : n >= 2 && n <= 4 ? 'hvězdičky' : 'hvězdiček');

    // Hvězdičky talentu (1–3); next = postup k další ve dvanáctinách (Nest.talentNext, null = neroste): první nezískaná hvězdička
    // se zleva vybarví. Popis pro čtečku: „Talent: 1 hvězdička ze 3, další hvězdička z poloviny“
    const PART_WORDS = ['', 'začíná', 'začíná', 'ze čtvrtiny', 'z třetiny', 'z třetiny', 'z poloviny', 'ze dvou třetin', 'ze dvou třetin', 'ze tří čtvrtin', 'skoro celá', 'skoro celá'];
    const starsLabel = (n, part, max = 3) => `Talent: ${n} ${starWord(n)} ze ${max}${part ? `, další hvězdička ${PART_WORDS[part]}` : ''}`;
    const talentStars = (n, next = null, max = 3) => {
        const part = next > 0 && next < 12 && n < max ? next : 0;
        const off = Math.max(0, max - n - (part ? 1 : 0));
        const partHtml = part ? `<span data-star-part="${part}" class="hn-star-part hn-star-fill-${part}"><span class="hn-stars-off">★</span><span class="hn-star-top" aria-hidden="true">★</span></span>` : '';
        return `<span data-talent-stars="${n}" class="hn-stars shrink-0 font-black tracking-tight" role="img" aria-label="${esc(starsLabel(n, part, max))}">${'★'.repeat(n)}${partHtml}<span class="hn-stars-off">${'★'.repeat(off)}</span></span>`;
    };

    // Rada k dnešní péči (Nest.careToday tip): co ještě pomůže Poutu, v rodu tvora
    const careTip = (c, care, today) => {
        if (!care) return '';
        if (care.big) return 'Velká péče: Pouto dnes poroste.';
        if (care.tip === 'pet') return `Pomazli ${fem(c, 'ji', 'ho')}: podrž na ${fem(c, 'ní', 'něm')} prst.`;
        if (care.tip === 'jidlo') return `Dej ${fem(c, 'jí', 'mu')} oblíbené jídlo.`;
        return (c.done || {}).odpocinek === today ? `Uspi ${fem(c, 'ji', 'ho')} znovu pro radost.` : `Uspi ${fem(c, 'ji', 'ho')} a pak znovu pro radost.`;
    };
    // Řádek Dnešní péče pod vlastnostmi (jen mládě, kterému Pouto roste): body dne jako 4 srdíčka a rada; při 4 bodech velká péče
    const careHtml = (c, care, today) => {
        if (!care) return '';
        const dots = Array.from({ length: care.of }, (_, i) => `<i class="hn-care-dot${i < care.points ? ' hn-care-on' : ''}"></i>`).join('');
        return `<p data-care-today="${care.points}"${care.big ? ' data-care-big' : ''} class="hn-ink-2 flex items-start gap-1.5 px-0.5 text-[11px] font-bold leading-snug">
            <i data-lucide="heart" class="hn-accent mt-px h-3.5 w-3.5 shrink-0"></i><span class="min-w-0"><span class="hn-ink whitespace-nowrap">Dnešní péče: ${care.points} ze ${care.of}</span> <span class="hn-care-dots inline-flex gap-0.5 align-middle" aria-hidden="true">${dots}</span> ${esc(careTip(c, care, today))}</span></p>`;
    };

    // Oznámení v hnízdě (událost talent-up z Nest.settle): „Talent zesílil: Zimní zpěváček ★★ (Šiška).“
    const talentUpText = (state, e) => {
        const c = state.c[e.id];
        const t = c && Nest.TALENTS[c.sp];
        return t ? `Talent zesílil: ${t.name} ${'★'.repeat(e.stars)} (${c.name || Nest.SPECIES[c.sp].short}).` : '';
    };

    // Pouto parťáka (nest-pouto.js): řádek na kartě vlastnosti, věta v okně s vysvětlením a oznámení nového pírka, které nezvedlo
    // talent. next = Nest.poutoNext { day, when }
    const shortDay = (day) => { const [, m, d] = day.split('-').map(Number); return `${d}.\u00a0${m}.`; };
    const poutoCard = (next) => `Roste i parťákovi. ${next.when === 'dnes' ? 'Stačí si dnes zahrát.' : next.when === 'zitra' ? 'Za dnešek přibude zítra.' : `Dál poroste od ${shortDay(next.day)}`}`;
    const poutoWhen = (next) => (next.when === 'dnes' ? 'Zahraj si dnes a kousek přibude.' : next.when === 'zitra' ? 'Kousek za dnešní hraní přibude zítra.' : `Další kousek přibude za hraní od ${shortDay(next.day)}`);
    const poutoUpText = (state, e) => {
        const c = state.c[e.id];
        return c ? `Pouto zesílilo: ${c.name || Nest.SPECIES[c.sp].short} má ${e.p} ${e.p <= 4 ? 'pírka' : 'pírek'}.` : '';
    };

    // Bublina „Podrž na mně prst.“ nad tvorem v hnízdě: { d: dny, kdy se ukázala, h: 1 = hráč se už mazlil podržením }
    const PET_TIP_KEY = 'mudrlant.nestPetTip';
    const PET_TIP_DAYS = 3;
    const PET_TIP_TEXT = 'Podrž na mně prst.';
    const petTipParse = (raw) => ({ d: raw && Array.isArray(raw.d) ? raw.d.filter(day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)).slice(-PET_TIP_DAYS) : [], h: raw && raw.h === 1 ? 1 : 0 });
    const petTipDue = (raw, today) => { const t = petTipParse(raw); return !t.h && t.d.length < PET_TIP_DAYS && !t.d.includes(today); };
    const petTipShown = (raw, today) => { const t = petTipParse(raw); return { ...t, d: t.d.includes(today) ? t.d : [...t.d, today].slice(-PET_TIP_DAYS) }; };
    const petTipHeld = (raw) => ({ ...petTipParse(raw), h: 1 });

    return { talentStars, starsLabel, careTip, careHtml, talentUpText, poutoCard, poutoWhen, poutoUpText, PET_TIP_KEY, PET_TIP_DAYS, PET_TIP_TEXT, petTipParse, petTipDue, petTipShown, petTipHeld };
});
