// Společný vzhled Kvízu dne a Dnešních otázek: postup jako dílky v hlavičce (10 a 16), kompaktní verdikt a cesta k další hře dne.
// Dílky a rámeček verdiktu vypadají jako v Řazení a Na mapě (src/input.css: raz-dilek, mapa-verdikt), vlastní třídy mají předponu den-.
// Čisté funkce data → HTML (h = obrázky a štítky připravené v app.js) a jedno místo, které kreslí postup do hlavičky (paintPostup).
// Texty, stav hry a klepnutí drží app.js. Testy: tests/denni-vzhled.test.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantDenniVzhled = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

    // --- Postup: jeden dílek za otázku ---
    // bits = výsledky po otázkách (true správně, false špatně, jinak ještě ne), now = otázka, která je právě na řadě
    const states = ({ total, bits = [], now = -1 }) => Array.from({ length: Math.max(0, total) }, (_, index) => (bits[index] === true ? 'ok' : bits[index] === false ? 'miss' : index === now ? 'now' : ''));
    // Zelený dílek správně, červený s proužky špatně (poznat jde i bez barev), bílý s okrajem právě teď, bledý čeká; fresh = právě zodpovězený
    const postupHtml = (list, fresh = -1) => list.map((state, index) => `<span class="den-dilek${state ? ` den-dilek-${state}` : ''}${index === fresh ? ' den-dilek-novy' : ''}"></span>`).join('');
    const postupLabel = (list) => {
        const done = list.filter(state => state === 'ok' || state === 'miss').length;
        return `Hotovo ${done} z ${list.length}, správně ${list.filter(state => state === 'ok').length}`;
    };
    // Dílky leží na spodním okraji hlavičky (nahradí barevnou čáru), takže obsahu neuberou místo. spec = { key, total, bits, now }, null = bez
    // dílků. Volá se po každé změně hlavičky (app.js updateControlsUI); překreslí se jen při změně, čerstvý dílek jednou poskočí
    let shown = null;
    const paintPostup = (header, spec) => {
        if (!header) return;
        let bar = header.querySelector('[data-postup]');
        header.classList.toggle('den-hlavicka', Boolean(spec));
        if (!spec) { if (bar) bar.remove(); shown = null; return; }
        const list = states(spec);
        const text = list.join(',');
        if (!bar) {
            bar = header.ownerDocument.createElement('div');
            bar.setAttribute('data-postup', '');
            bar.setAttribute('role', 'img');
            header.appendChild(bar);
        } else if (shown && shown.key === spec.key && shown.text === text) return;
        const before = shown && shown.key === spec.key ? shown.text.split(',') : null;
        const fresh = before ? list.findIndex((state, index) => (state === 'ok' || state === 'miss') && before[index] !== state) : -1;
        bar.className = `den-postup${list.length > 12 ? ' den-postup-husty' : ''}`;
        bar.setAttribute('aria-label', postupLabel(list));
        bar.innerHTML = postupHtml(list, fresh);
        shown = { key: spec.key, text };
    };

    // --- Verdikt po odpovědi ---
    // Štítky XP v jednom řádku. Rozpis, za co jsou, se rozbalí klepnutím (jen když má víc částí), ať verdikt nezabere půl telefonu
    const xpHtml = ({ chips = '', parts = [] }) => {
        if (!chips) return '';
        if (parts.length < 2) return `<div class="den-xp">${chips}${parts.length ? ` <span class="den-xp-za">${esc(parts[0].label)}</span>` : ''}</div>`;
        return `<details data-xp-detail class="den-xp"><summary>${chips} <span class="den-xp-za">za co</span><i data-lucide="chevron-down" class="den-xp-sipka h-4 w-4 shrink-0"></i></summary><ul>${parts.map(part => `<li>+${part.xp} XP ${esc(part.label)}</li>`).join('')}</ul></details>`;
    };
    // Řádek odpovědi: správná zeleně, hráčova přeškrtnutá; s popisem (ref) je celý řádek tlačítko, které ho otevře
    const answerRow = ({ label, ref = null }, right) => {
        const inside = `<i data-lucide="${right ? 'circle-check' : 'circle-x'}" class="h-5 w-5 shrink-0"></i>
                    <span class="min-w-0 flex-1 wrap-anywhere">${right ? `<span class="den-odpoved-popis">Správná odpověď</span><b>${esc(label)}</b>` : `Tvoje odpověď: <s>${esc(label)}</s>`}</span>`;
        const attrs = right ? 'data-correct-answer' : 'data-wrong-answer';
        const cls = `den-odpoved den-odpoved-${right ? 'ok' : 'miss'}`;
        return ref ? `<button type="button" ${attrs} data-action="item-info" data-topic="${esc(ref.topic)}" data-id="${esc(ref.id)}" aria-label="${esc(`${right ? 'Správná odpověď' : 'Tvoje odpověď'}: ${label}. Ukázat popis`)}" class="${cls}">${inside}<i data-lucide="info" class="h-4 w-4 shrink-0 opacity-70"></i></button>`
            : `<div ${attrs} class="${cls}">${inside}</div>`;
    };
    // ok, title („Správně! +4 body“), note („Bez nápovědy“, „Vedle o 120 km“), owl / total / stats / xp = hotové HTML,
    // correct a wrong = { label, ref }; fresh = první vykreslení po odpovědi (sova vyskočí, src/input.css verdict-*)
    const verdictHtml = ({ ok, title, note = '', owl = '', total = '', stats = '', xp = '', correct = null, wrong = null, fresh = false }) => `
                <div data-verdict tabindex="-1" class="${fresh ? `verdict-${ok ? 'hit' : 'miss'} ` : ''}mapa-verdikt mapa-verdikt-${ok ? 'full' : 'miss'} den-verdikt shrink-0 outline-none">
                    ${owl}
                    <div class="min-w-0 flex-1">
                        <p class="den-verdikt-titul">${esc(title)}</p>
                        ${note ? `<p class="den-verdikt-pozn">${esc(note)}</p>` : ''}
                        ${stats}
                        ${xp}
                    </div>
                    ${total}
                    ${correct || wrong ? `<div class="den-verdikt-radky">${correct ? answerRow(correct, true) : ''}${wrong ? answerRow(wrong, false) : ''}</div>` : ''}
                </div>`;

    // --- Panel otázky: pod okrajem je další text ---
    // Delší popis se posouvá uvnitř plochy. Dokud pod okrajem něco je, spodní hrana se rozplývá (src/input.css [data-vic]), po dojetí zmizí
    const watchMore = (rootEl) => {
        rootEl.querySelectorAll('[role="tabpanel"]').forEach(panel => {
            const scroller = panel.firstElementChild;
            if (!scroller || !scroller.classList.contains('overflow-y-auto')) return;
            const mark = () => panel.toggleAttribute('data-vic', scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop > 6);
            mark();
            scroller.addEventListener('scroll', mark, { passive: true });
        });
    };

    // --- Cesta dál: další hra dne, která ještě čeká ---
    // tiles = popisy her dne (app.js DNES_HRY), own = klíč hry, která právě skončila
    const keyOf = (tile) => tile.key || String(tile.id || '').replace(/-card$/, '');
    const nextGame = (tiles, own) => tiles.find(tile => tile && !tile.done && keyOf(tile) !== own && tile.action) || null;
    const nextHtml = (tile, cls, artHtml = '') => (tile
        ? `<button type="button" data-next-game="${esc(keyOf(tile))}" data-action="${esc(tile.action)}" class="${cls}">${artHtml}<span class="min-w-0 wrap-anywhere">Dál: ${esc(tile.title)}</span> <i data-lucide="arrow-right" class="h-5 w-5 shrink-0"></i></button>` : '');

    return { states, postupHtml, postupLabel, paintPostup, xpHtml, answerRow, verdictHtml, watchMore, nextGame, nextHtml };
});
