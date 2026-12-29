// Karetní duel: změna tvorů v balíčku (docs/sovicka/85-karetni-duel.md, oddíl 85.32). Otevírá ji přehled balíčku (duel-vyber-ui.js).
// - Nahoře je dvanáct míst v balíčku, dole všichni ostatní tvorové hráče. Klepnutí na tvora dole ho přidá, klepnutí nahoře ho
//   vyřadí. Když je balíček plný, první klepnutí vybere, kdo přijde, a druhé místo koho.
// - Volné místo doplní půjčený tvor sám, tady je jen označené.
// - Všichni jsou vidět najednou bez posouvání: velikost karet počítá duel-mrizka-ui.js. Když by byly moc malé, rozdělí se do záložek
//   podle skupin a záložky už pak zůstanou, dokud je obrazovka otevřená.
// - Každá změna platí a ukládá se hned, takže nic nezmizí ani po odchodu šipkou. Hotovo jen zavře obrazovku.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-karta-alba-ui.js') : root.MudrlantDuelAlba,
        isNode ? require('./duel-mrizka-ui.js') : root.MudrlantDuelMrizka
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelSestava = api;
})(typeof self !== 'undefined' ? self : this, (K, Karta, Alba, Mrizka) => {
    'use strict';
    const R = K.RULES;
    const { ART, esc, img } = Karta;
    const SPARE = 2; // o tolik karet víc se musí vedle velkých míst vejít, ať je kam vyřadit
    const BIG = 70; // od této šířky ostatních karet smí být místa v balíčku velká (tři řady po čtyřech)
    const GROUP_NAME = { sova: 'Sovy', ptak: 'Ptáci', plaz: 'Plazi', bezob: 'Bezobratlí', baj: 'Bájní', savec: 'Savci' };
    const groupOf = (id) => K.SPECIES[id].g;
    // Místa v balíčku: velká (tři řady po čtyřech), dokud vedle nich zbývá dost místa pro ostatní tvory (count), jinak malá (dvě řady po šesti)
    const plansFor = (width, height, count) => {
        const big = Mrizka.layout(R.CREATURES, width, height * 0.62, { cols: [4], full: false });
        const small = Mrizka.layout(R.CREATURES, width, height, { cols: [6], gap: 5, full: false, min: 38, max: 64 });
        if (big && count < Infinity) {
            const rest = Mrizka.layout(count + SPARE, width, height - Mrizka.heightOf(big));
            if (rest && rest.w >= BIG) return big;
        }
        return small;
    };
    // Rozložení ostatních tvorů: všichni najednou, nebo null = moc malé, rozdělit do záložek
    const restLayout = (count, width, height) => Mrizka.layout(count, width, height);
    // Velikost karet se nemění s každým klepnutím: mřížka zůstane, dokud se do ní count karet vejde a nová by je znatelně nezvětšila
    const holds = (grid, count, best) => Boolean(grid) && count <= grid.cols * grid.rows && Boolean(best) && best.w * best.h < grid.w * grid.h * 1.3;
    // V záložce se karty podle potřeby zmenší víc, ať se ani největší skupina neposouvá (31 ptáků na 360×640: sedm vedle sebe po 42 px)
    const tabLayout = (count, width, height) => [{}, { min: 44, gap: 6 }, { min: 40, gap: 4 }, { min: 30, gap: 4 }].reduce((grid, options) => grid || Mrizka.layout(count, width, height, options), null);

    // Skupina, jejíž karty by v jedné záložce byly užší nebo nižší než TOUCH, se rozdělí na dvě podle abecedy (Ptáci A–K a L–Ž). Hranice je
    // u začátku jména nejblíž polovině, takže stejné písmeno je vždy celé v jedné záložce. null = skupina má jen jedno písmeno
    const TOUCH = 40;
    const letterOf = (id) => { const name = Karta.nameOf(id); return /^ch/i.test(name) ? 'Ch' : name[0].toUpperCase(); };
    const splitGroup = (ids) => {
        const sorted = [...ids].sort((a, b) => Karta.nameOf(a).localeCompare(Karta.nameOf(b), 'cs'));
        const cuts = sorted.map((id, i) => i).filter(i => i && letterOf(sorted[i]) !== letterOf(sorted[i - 1]));
        if (!cuts.length) return null;
        const cut = cuts.reduce((best, i) => (Math.abs(i - sorted.length / 2) < Math.abs(best - sorted.length / 2) ? i : best));
        return { second: new Set(sorted.slice(cut)), labels: [`A–${letterOf(sorted[cut - 1])}`, `${letterOf(sorted[cut])}–Ž`] };
    };

    // ctx: { load() = plán přípravy, getPrep(), save(druhy, start) uloží volbu (start = plán a příprava při otevření), draw(html),
    //   renderIcons, sort(karty), adviceOf(karty), adviceHtml(rada), countText(vlastních), motion (Mrizka.create), sound(name), done() }
    const create = (ctx) => {
        let S = null; // { start, cards: druh → karta, order: [druhy], slots: [druh nebo null], recommended, pending, tabbed, group (záložka), split: skupina → splitGroup, els, inGrid, outGrid }
        const here = () => (S && S.root.isConnected ? S.root : null);
        const chosen = () => S.slots.filter(Boolean);
        const rest = () => S.order.filter(id => !S.slots.includes(id));
        // Záložka tvora: skupina, u rozdělené skupiny skupina-1 nebo skupina-2
        const tabOf = (id) => { const g = groupOf(id); const cut = S.split && S.split[g]; return cut ? `${g}-${cut.second.has(id) ? 2 : 1}` : g; };
        const zone = (name) => S.root.querySelector(`[data-ds="${name}"]`);

        const shell = () => `
            <section class="dv dv-zmena" data-duel="vlastni">
                <div class="dv-head" data-ds="head" aria-live="polite"></div>
                <div class="dv-tray dv-tray-in"><p class="dv-tray-cap"><b>V balíčku</b><span data-ds="count"></span></p><div class="dv-grid" data-ds="in" data-du="muj-balicek"></div></div>
                <div class="dv-tray dv-tray-out"><p class="dv-tray-cap"><b>Můžeš přidat</b><span data-ds="left"></span></p><div class="dv-groups" data-ds="groups" role="tablist" aria-label="Skupiny tvorů" hidden></div><div class="dv-grid" data-ds="out" data-du="nabidka-karet"></div><p class="dv-none" data-ds="none" hidden></p></div>
                <div class="dv-actions"><button type="button" class="dv-go dv-go-light" data-duel-act="suggest">Doporučená sestava</button><button type="button" class="dv-go" data-duel-act="confirm" data-du="hotovo">Hotovo</button></div>
            </section>`;
        const free = () => { const el = document.createElement('span'); el.className = 'dv-free'; el.innerHTML = `${img(`${ART}/typ-tvor.webp`)}<b>půjčený</b>`; return el; };
        // Prvek karty se jen přesouvá mezi místy, takže obrázek nebliká. Karta z alba dokreslená mezitím se doplní
        const elOf = (id) => {
            const card = S.cards.get(id);
            let el = S.els.get(id);
            if (!el) {
                el = document.createElement('button');
                el.type = 'button';
                el.className = 'dv-card';
                Object.assign(el.dataset, { duelAct: 'toggle', id, card: JSON.stringify(card) });
                el.setAttribute('aria-label', Karta.labelOf(card));
                S.els.set(id, el);
            }
            if (!el.firstElementChild || (!el.querySelector('.dk-alb') && Alba.urlOf(card))) el.innerHTML = Karta.face(card);
            return el;
        };

        // Věta nahoře říká, co udělat teď, a na slabou sestavu upozorní na stejném místě, ať karty neposkakují
        const headHtml = (left) => {
            if (S.pending) return `<h2>Místo koho přijde ${esc(Karta.nameOf(S.pending))}?</h2><p>Klepni na tvora v balíčku</p>`;
            const advice = ctx.adviceOf(chosen().map(id => S.cards.get(id)));
            if (advice) return ctx.adviceHtml(advice);
            if (!left) return '<h2>Všichni tvoji tvorové jsou v balíčku</h2><p>Klepni na tvora a přijde za něj půjčený</p>';
            return '<h2>Klepni na tvora, kterého chceš přidat</h2><p>Klepni na tvora v balíčku a přijde za něj půjčený</p>';
        };
        const groupsHtml = () => K.GROUP_IDS.filter(g => S.order.some(id => groupOf(id) === g)).flatMap(g => (S.split && S.split[g] ? [`${g}-1`, `${g}-2`] : [g])).map(tab => {
            const [g, part] = tab.split('-');
            const n = rest().filter(id => tabOf(id) === tab).length;
            const name = part ? S.split[g].labels[part - 1] : GROUP_NAME[g];
            return `<button type="button" role="tab" data-duel-act="group" data-id="${tab}" aria-selected="${S.group === tab}"${part ? ` aria-label="${GROUP_NAME[g]} ${name}, ${n}"` : ''}${n ? '' : ' data-empty="1"'}><span>${Karta.medal(g)}<b>${n}</b></span><small>${name}</small></button>`;
        }).join('');

        // Vše podle stavu S. moved = druhy, které hráč přesunul (letí nad ostatními)
        const paint = ({ moved = [], still = false } = {}) => {
            if (!here()) return;
            const [inEl, outEl, groupsEl] = [zone('in'), zone('out'), zone('groups')];
            const before = new Map();
            if (!still) S.els.forEach((el, id) => { if (el.isConnected) before.set(id, el.getBoundingClientRect()); });
            const tabBox = (id) => { const el = groupsEl.querySelector(`[data-id="${tabOf(id)}"]`); return el ? el.getBoundingClientRect() : null; };
            const left = rest();
            const focus = document.activeElement; // přesunem v dokumentu by karta přišla o zaměření

            const head = zone('head');
            head.innerHTML = Karta.glueHtml(headHtml(left.length));
            ctx.renderIcons(head);
            zone('count').textContent = ctx.countText(chosen().length);
            zone('left').textContent = String(left.length);
            zone('left').parentElement.classList.toggle('dv-tray-empty', !left.length);

            // Místo pro obě mřížky dohromady je stálé, rozdělí se podle toho, kolik tvorů zbývá. Velikost karet se drží, dokud se vejdou
            groupsEl.hidden = !S.tabbed;
            groupsEl.parentElement.classList.toggle('dv-tabbed', S.tabbed);
            if (S.tabbed) groupsEl.innerHTML = Karta.glueHtml(groupsHtml());
            const width = outEl.clientWidth;
            if (!S.inGrid) S.inGrid = plansFor(width, inEl.clientHeight + outEl.clientHeight, S.tabbed ? Infinity : left.length);
            inEl.style.setProperty('height', `${Mrizka.heightOf(S.inGrid).toFixed(1)}px`);
            const height = outEl.clientHeight;
            if (S.tabbed && !S.split) {
                S.split = {};
                for (const g of K.GROUP_IDS) {
                    const ids = S.order.filter(id => groupOf(id) === g);
                    const grid = ids.length ? tabLayout(ids.length, width, height) : null;
                    if (ids.length && (!grid || Math.min(grid.w, grid.h) < TOUCH)) { const cut = splitGroup(ids); if (cut) S.split[g] = cut; }
                }
                const [g] = S.group.split('-');
                S.group = S.split[g] ? (S.group === g ? `${g}-1` : S.group) : g;
                if (moved.length) S.group = tabOf(moved[0]);
                groupsEl.innerHTML = Karta.glueHtml(groupsHtml());
            }
            const count = S.tabbed ? S.order.filter(id => tabOf(id) === S.group).length : left.length;
            if (S.tabbed) S.outGrid = tabLayout(count, width, height);
            else { const best = restLayout(count, width, height); if (!holds(S.outGrid, count, best)) S.outGrid = best; }
            if (!S.outGrid) {
                S.tabbed = true;
                S.inGrid = null;
                S.group = moved.length ? groupOf(moved[0]) : K.GROUP_IDS.find(g => left.some(id => groupOf(id) === g));
                paint({ moved, still });
                return;
            }
            const shown = S.tabbed ? left.filter(id => tabOf(id) === S.group) : left;

            inEl.replaceChildren(...S.slots.map(id => (id ? elOf(id) : free())));
            outEl.replaceChildren(...shown.map(elOf));
            zone('none').hidden = shown.length > 0;
            zone('none').textContent = Karta.glue(left.length ? 'Z téhle skupiny jsou v balíčku všichni' : 'Sem přijdou tvorové, které vyřadíš');
            Mrizka.apply(inEl, S.inGrid);
            Mrizka.apply(outEl, S.outGrid);
            const weak = (ctx.adviceOf(chosen().map(id => S.cards.get(id))) || { drop: [] }).drop;
            S.els.forEach((el, id) => {
                el.classList.toggle('dv-weak', weak.includes(id));
                el.classList.toggle('dv-next', S.pending === id);
                el.setAttribute('aria-pressed', String(S.slots.includes(id)));
            });
            S.root.classList.toggle('dv-asking', Boolean(S.pending));
            const suggest = S.root.querySelector('[data-duel-act="suggest"]');
            suggest.hidden = Boolean(weak.length) || (S.recommended.length === chosen().length && S.recommended.every(id => S.slots.includes(id)));

            if (focus && focus !== document.activeElement && S.root.contains(focus)) focus.focus({ preventScroll: true });
            if (still) return;
            S.els.forEach((el, id) => {
                const from = before.get(id);
                const lift = moved.includes(id);
                if (el.isConnected) { const start = from || (lift && S.tabbed ? tabBox(id) : null); if (start) ctx.motion.fly(el, start, lift); else ctx.motion.pop(el); }
                else if (from && lift) { ctx.motion.vanish(el, from, tabBox(id), S.root); ctx.motion.nudge(groupsEl.querySelector(`[data-id="${tabOf(id)}"] span`)); }
            });
        };

        const change = (slots, moved) => { S.slots = slots; S.pending = ''; ctx.save(chosen(), S.start); ctx.sound('duel-vyber'); paint({ moved }); };
        const open = () => {
            const p = ctx.load();
            const own = ctx.sort(p.own).map(card => card.id);
            const cards = new Map(p.species.map(card => [card.id, card]));
            S = {
                start: { plan: p, prep: ctx.getPrep() }, cards, order: ctx.sort(p.species).map(card => card.id), recommended: p.recommended, pending: '', tabbed: false, group: '', split: null, els: new Map(), inGrid: null, outGrid: null,
                slots: [...own, ...Array(Math.max(0, R.CREATURES - own.length)).fill(null)]
            };
            S.root = ctx.draw(shell());
            paint({ still: true });
            const button = S.root.querySelector('[data-duel-act="confirm"]').getBoundingClientRect();
            ctx.motion.deal([...S.root.querySelectorAll('.dv-tray-out .dv-card')].slice(0, 40), button);
            [...S.root.querySelectorAll('.dv-tray-in .dv-grid > *')].forEach((el, i) => ctx.motion.pop(el, i * 18));
        };
        const drop = (ids) => change(S.slots.map(id => (ids.includes(id) ? null : id)), ids);

        const actions = {
            toggle: (el) => {
                const id = el.dataset.id;
                const at = S.slots.indexOf(id);
                if (at >= 0) {
                    if (!S.pending) { drop([id]); return; }
                    const next = S.pending;
                    change(S.slots.map(x => (x === id ? next : x)), [id, next]);
                    return;
                }
                const place = S.slots.indexOf(null);
                if (place >= 0) { change(S.slots.map((x, i) => (i === place ? id : x)), [id]); return; }
                S.pending = S.pending === id ? '' : id;
                paint();
                if (S.pending) ctx.motion.nudge(el);
            },
            group: (el) => { S.group = el.dataset.id; paint(); },
            suggest: () => {
                const want = S.recommended;
                const kept = S.slots.map(id => (want.includes(id) ? id : null));
                const add = S.order.filter(id => want.includes(id) && !kept.includes(id));
                const moved = [...chosen().filter(id => !want.includes(id)), ...add];
                change(kept.map(id => id || add.shift() || null), moved);
            },
            'swap-weak': () => { const advice = ctx.adviceOf(chosen().map(id => S.cards.get(id))); if (advice) drop(advice.drop); },
            confirm: () => ctx.done()
        };
        const relayout = () => { if (here()) { S.inGrid = null; S.outGrid = null; S.split = null; paint({ still: true }); } };
        return { open, actions, relayout, isOpen: () => Boolean(here()) };
    };

    return { SPARE, GROUP_NAME, plansFor, restLayout, tabLayout, splitGroup, create };
});
