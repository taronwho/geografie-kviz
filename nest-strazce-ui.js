// Hnízdo: strážce a hravé sovy, které jdou vidět (docs/sovicka/47-schopnosti-k-necemu.md, schválil hráč 13. 12. 2026). Jen texty
// a HTML bez stavu a bez DOMu, logiku má nest-strazce.js (Nest.forestFind, Nest.claimFind; události strazce, strazce-hra a
// strazce-up z Nest.settle). Péče v hnízdě (nest-pece-ui.js) odsud bere krátké zprávy „Šiška zahnala parazity.“, „Šiška si
// s mládětem pohrála.“ a „Šiška teď umí zahnat parazity!“, záložka Nálada (nest-ui.js) kartu strážce, který si dnes s mládětem
// pohrál, a Soví les (nest-les-ui.js) nález hravých sov: obrázek věci nad sovou, tlačítko Nález a větu pod voliérou.
// Texty v rodu tvora (Nest.isMasc), k hráči bez rodu. Bez inline stylů (CSP); odznak nálezu má stejné kývání jako dárek (.hn-gift).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestStrazceUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const fem = (c, f, m) => (Nest.isMasc(c) ? m : f);
    const nameOf = (c) => (c && (c.name || (Nest.SPECIES[c.sp] && Nest.SPECIES[c.sp].short))) || 'Strážce';
    const list = (parts) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} a ${parts[parts.length - 1]}` : parts[0] || '');

    // --- Zprávy v hnízdě (události z Nest.settle) ---
    // Co statečný strážce zařídil (nejvýš jedna zpráva denně)
    const guardText = (c, what) => {
        const n = nameOf(c);
        if (what === 'paraziti') return `${n} ${fem(c, 'zahnala', 'zahnal')} parazity.`;
        if (what === 'nemoc') return `${n} ${fem(c, 'hlídala', 'hlídal')} a mládě zatím neonemocnělo.`;
        if (what === 'vejce') return `${n} ${fem(c, 'hlídala', 'hlídal')} a vejce zatím nenastydlo.`;
        return `${n} ${fem(c, 'hlídala', 'hlídal')}, nepořádku přibylo méně.`;
    };
    // Hravý strážce si pohrál s mládětem (splnil mu Náladu)
    const playText = (c, kids = 1) => `${nameOf(c)} si s ${kids > 1 ? 'mláďaty' : 'mládětem'} ${fem(c, 'pohrála', 'pohrál')}.`;
    // Nová dovednost (Odvaha nebo Hravost dosáhla 3 či 5): jedna věta za tvora
    const SKILL_WORDS = { o3: 'zahnat parazity', o5: 'oddálit nemoc o den' };
    const skillUpText = (c, keys, guard) => {
        const play = keys.includes('h5') ? 'každý třetí den' : '';
        const brave = keys.filter(key => SKILL_WORDS[key]).map(key => SKILL_WORDS[key]);
        const hasPlay = keys.includes('h3') || keys.includes('h5');
        const n = nameOf(c);
        const text = brave.length
            ? `${n} teď umí ${list([...brave, ...(hasPlay ? [`hrát si s mládětem${play ? ` ${play}` : ''}`] : [])])}!`
            : `${n} si teď umí hrát s mládětem${play ? ` ${play}` : ''}!`;
        return guard ? text : `${text} Pomůže, až bude strážcem hnízda.`;
    };
    // Pořadí: co strážce zařídil, hraní s mládětem, nové dovednosti (za tvora jedna věta)
    const news = (state, events) => {
        const known = events.filter(e => state.c[e.id]);
        const ups = new Map();
        for (const e of known.filter(x => x.kind === 'strazce-up')) {
            const up = ups.get(e.id) || { keys: [], guard: false };
            ups.set(e.id, { keys: [...up.keys, ...(e.keys || [])], guard: up.guard || Boolean(e.guard) });
        }
        return [
            ...known.filter(e => e.kind === 'strazce').map(e => guardText(state.c[e.id], e.what)),
            ...known.filter(e => e.kind === 'strazce-hra').map(e => playText(state.c[e.id], (e.kids || []).length)),
            ...[...ups].map(([id, up]) => skillUpText(state.c[id], up.keys, up.guard))
        ];
    };

    // --- Záložka Nálada: dnes si s mládětem pohrál strážce ---
    // Karta na začátku záložky (neklepe se na tvora, klepnutí jen řekne, co se stalo); hráč může Náladu splnit i sám
    const playCard = (state) => {
        const gid = Nest.guardianId(state);
        const g = gid ? state.c[gid] : null;
        if (!g) return null;
        return {
            item: '', kind: 'info', need: 'nalada', name: nameOf(g), icon: 'puzzle', ready: false, guard: true,
            why: `${playText(g)} Pohrát si můžeš i ty.`, effect: `${fem(g, 'Pohrála', 'Pohrál')} si s mládětem`
        };
    };

    // --- Soví les: nález hravých sov ---
    const mixedOf = (state) => Nest.forest(state).some(id => Nest.isCreatureSp(state.c[id].sp));
    const groupText = (state, some = '') => (mixedOf(state) ? `Hraví obyvatelé lesa si hráli a ${some}našli` : `Hravé sovy si hrály a ${some}našly`);
    const itemName = (id) => Nest.ITEMS[id].name.toLowerCase();
    // Obrázek nalezené věci nad tím, kdo ji našel (vlevo nahoře, dárek je vpravo)
    const findBadge = (find, id, img) => (find && find.id === id
        ? `<span data-forest-find class="hn-gift pointer-events-none absolute -left-1 -top-1">${img(Nest.itemArt(find.item), 'h-7 w-7 object-contain drop-shadow')}</span>` : '');
    const findButton = (find, pick, img, cls) => (find && find.id === pick
        ? `<button type="button" data-action="nest-find" data-id="${esc(pick)}" aria-label="${esc(`Nález: ${Nest.ITEMS[find.item].name}`)}" class="${cls} min-w-0 flex-1">${img(Nest.itemArt(find.item), 'h-6 w-6 object-contain')}Nález</button>` : '');
    // Věta pod voliérou místo obvyklé rady, dokud nález čeká
    const findHint = (state, find) => `<p data-forest-find-hint class="hn-ink-2 shrink-0 px-1 text-center text-[12.5px] font-semibold leading-snug">${esc(`${groupText(state, 'něco ')}. Klepni na ${find.owl ? 'sovu' : 'tvora'} s nálezem.`)}</p>`;
    // Po vyzvednutí: „Hravé sovy si hrály a našly: šiška.“ (plná zásoba: místo věci peříčko)
    const findText = (state, result) => {
        const g = result.grant || {};
        const full = !Object.keys(g.i || {}).length && g.f ? ' Zásoba je plná, místo toho máš peříčko.' : '';
        return `${groupText(state)}: ${itemName(result.item)}.${full}`;
    };
    // Klepnutí na Nález: vyzvedne věc (jednou denně za celý les), krátká zpráva a překreslení
    const claimFind = ({ load, save, today, toast, sound, render }) => {
        const before = load();
        const result = Nest.claimFind(before, today());
        if (!result.ok) { toast(result.reason); return; }
        save(result.state);
        toast(findText(before, result));
        sound('nest');
        render();
    };

    return { claimFind, findBadge, findButton, findHint, findText, guardText, news, playCard, playText, skillUpText };
});
