// Karetní duel: vejce v přípravě balíčku (docs/sovicka/85-karetni-duel.md, oddíl 85.34). Hotový balíček vejce sám neobsahuje, hráč
// ho přidá místo jedné z ostatních karet. V balíčku smí být jen jedno.
// - Cesta z přehledu: tlačítko Přidat vejce → které vejce → místo které karty. Z okna výměny karty: řádek Vejce → které vejce.
// - Vlastní karta vejce z Hnízda mění jen vzhled. Kdo jich má víc, listuje jimi šipkami přímo na kartě a volba platí i pro příště.
// - Co je v nabídce a co smí do balíčku, počítá duel-balicek.js a duel-vyber-ui.js, tady je jen okno.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-balicek.js') : root.MudrlantDuelBalicek,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-karta-alba-ui.js') : root.MudrlantDuelAlba
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelVejce = api;
})(typeof self !== 'undefined' ? self : this, (K, Balicek, Texty, Karta, Alba) => {
    'use strict';
    const { ART, esc, img } = Karta;
    const HATCH = 'Vylíhne se z něj náhodný tvor stejné vzácnosti';
    const RULE = 'Vejce položíš na pole. Když v příštím tahu odpovíš správně, vylíhne se z něj náhodný tvor stejné vzácnosti. Jinak se vylíhne o tah později.';
    const LOOKS = 'Šipkami změníš vzhled své karty. Síla zůstane stejná.';
    const nameOf = (id) => K.EGGS[id].name;
    // „2 ze 4“, ale „1 z 5“: ze se píše před dvěma, třemi, čtyřmi, šesti a sedmi, před 14, 16 a 17 a před 30, 40, 60 a 70
    const outOf = (n) => (/^([23467]|1[467]|[3467]\d)$/.test(String(n)) ? 'ze' : 'z');
    const lookText = (n, count) => `Vzhled ${n} ${outOf(count)} ${count}`;
    const art = (cls = 've-art') => img(`${ART}/karta-vejce-vzacne.webp`, cls);

    // --- Řádek v okně výměny karty (id = karta, kterou hráč mění) ---
    const rowHtml = (p, id) => {
        if (!p.eggs.length) return '';
        const inDeck = Balicek.eggOf(p.others);
        if (inDeck && inDeck !== id) return `<div class="ve-row ve-row-off" data-ve-row="plno">${art()}<span><b>Vejce už v balíčku máš</b><small>Smí tam být jen jedno.</small></span></div>`;
        const mine = p.eggs.find(e => e.id === id);
        return `<button type="button" class="ve-row" data-ve-row data-duel-act="vejce" data-id="${esc(id)}">${art()}<span><b>${inDeck ? 'Jiné vejce' : 'Vejce'}</b><small>${mine && mine.looks > 1 ? 'Nebo jiný vzhled tvé karty' : HATCH}</small></span><i data-lucide="chevron-right"></i></button>`;
    };

    // --- Které vejce ---
    // on = vejce, které už v balíčku je a hráč ho právě mění
    const tileHtml = (p, card, on = '') => {
        const looks = p.ownEggs.filter(e => e.id === card.id);
        const at = looks.findIndex(e => e.ref === card.ref) + 1;
        const note = card.src === 'pujcena' ? 'Půjčené' : looks.length > 1 ? lookText(at, looks.length) : 'Tvoje karta';
        const arrow = (step, icon, label) => `<button type="button" class="ve-arrow ve-arrow-${step < 0 ? 'l' : 'r'}" data-duel-act="vejce-vzhled" data-id="${card.id}" data-step="${step}" aria-label="${label}"><i data-lucide="${icon}"></i></button>`;
        return `<div class="ve-one${on === card.id ? ' ve-on' : ''}" data-ve-egg="${card.id}">
            <button type="button" class="ve-pick" data-duel-act="vejce-vyber" data-id="${card.id}" aria-label="${esc(`${Karta.labelOf(card)} ${note}.`)}">${Karta.face(card)}<b>${esc(nameOf(card.id))}</b><small>${esc(note)}</small></button>
            ${looks.length > 1 ? arrow(-1, 'chevron-left', 'Předchozí vzhled') + arrow(1, 'chevron-right', 'Další vzhled') : ''}
            ${on === card.id ? '<em>v balíčku</em>' : ''}</div>`;
    };
    // Vejce, která hráč teď do duelu vzít nemůže, a co pro ně udělat
    const missingText = (p) => {
        const gone = K.EGG_IDS.filter(id => !p.eggs.some(e => e.id === id)).map(id => nameOf(id).replace(/ vejce$/, ''));
        if (!gone.length) return '';
        return gone.length > 1 ? `${gone[0]} a ${gone[1].toLowerCase()} vejce tu přibudou, až budeš mít v Hnízdě jejich kartu.` : `${gone[0]} vejce tu přibude, až budeš mít v Hnízdě jeho kartu.`;
    };
    const titleOf = (id) => (!id ? 'Přidat vejce' : K.EGGS[id] ? 'Změnit vejce' : `Vejce místo karty ${Karta.nameOf(id)}`);
    const windowHtml = (p, id = '') => {
        const missing = missingText(p);
        return `<h2>${esc(titleOf(id))}</h2><p class="du-box-note">${RULE}</p>
            <div class="ve-eggs" data-ve-eggs="${esc(id)}">${p.eggs.map(card => tileHtml(p, card, K.EGGS[id] ? id : '')).join('')}</div>
            ${p.eggs.some(e => e.looks > 1) ? `<p class="ve-note" data-ve-looks>${LOOKS}</p>` : ''}${missing ? `<p class="ve-note" data-ve-missing>${esc(missing)}</p>` : ''}
            <button type="button" class="dv-go dv-go-light" ${id ? `data-duel-act="swap" data-id="${esc(id)}">Zpět na karty` : 'data-duel-act="close">Zavřít'}</button>`;
    };

    // --- Místo které karty (jen z přehledu, kde hráč začal vejcem) ---
    const placeHtml = (p, egg) => `<h2>Místo které karty?</h2><p class="du-box-note">${esc(nameOf(egg))} nahradí jednu z ostatních karet. Klepni na tu, kterou dáš pryč.</p>
        <div class="ve-places" data-ve-places="${egg}">${p.others.map(id => ({ id })).map(card => `<button type="button" class="dv-choice ve-place" data-duel-act="vejce-misto" data-id="${esc(card.id)}" aria-label="${esc(Karta.labelOf(card))}">${Karta.tile(card)}</button>`).join('')}</div>
        <button type="button" class="dv-go dv-go-light" data-duel-act="vejce">Zpět na vejce</button>`;

    // ctx: { load(), getPrep(), setPrep(prep), exchange(plan, prep, id, next), openBox(html, popisek), closeBox(), renderIcons, sound(jméno),
    //   motion (duel-mrizka-ui.js create), render() = překreslit přehled, changed() = překreslit jen vejce na přehledu pod oknem }
    const create = (ctx) => {
        const box = (sel) => document.querySelector(`[data-duel-float] ${sel}`);
        const open = (id = '') => {
            const p = ctx.load();
            Alba.prepare(p.eggs, { first: true });
            ctx.openBox(windowHtml(p, id), titleOf(id));
        };
        const swap = (id, egg) => {
            ctx.closeBox();
            ctx.setPrep(ctx.exchange(ctx.load(), ctx.getPrep(), id, egg));
            ctx.sound('duel-vyber');
            ctx.render();
        };
        const actions = {
            vejce: (el) => open(el.dataset.id || ''),
            'vejce-vzhled': (el) => {
                const { id } = el.dataset;
                const step = Number(el.dataset.step);
                const before = ctx.load();
                const ref = Balicek.nextLook(before.ownEggs, id, before.eggs.find(e => e.id === id).ref, step);
                ctx.setPrep({ ...ctx.getPrep(), looks: { ...ctx.getPrep().looks, [id]: ref } });
                const p = ctx.load();
                const card = p.eggs.find(e => e.id === id);
                Alba.prepare([card], { first: true });
                const old = box(`[data-ve-egg="${id}"]`);
                old.insertAdjacentHTML('afterend', Texty.glueHtml(tileHtml(p, card, box('[data-ve-eggs]').dataset.veEggs)));
                const tile = old.nextElementSibling;
                old.remove();
                ctx.renderIcons(tile);
                tile.querySelector(`[data-step="${step}"]`).focus({ preventScroll: true });
                ctx.sound('duel-vyber');
                ctx.motion.run(tile.querySelector('.dk'), [{ transform: `translateX(${step * 26}px) rotate(${step * 5}deg)`, opacity: 0.1 }, { transform: 'none', opacity: 1 }], 200);
                if (p.others.includes(id)) ctx.changed();
            },
            'vejce-vyber': (el) => {
                const egg = el.dataset.id;
                const id = box('[data-ve-eggs]').dataset.veEggs;
                if (!id) ctx.openBox(placeHtml(ctx.load(), egg), 'Místo které karty');
                else if (id === egg) ctx.closeBox();
                else swap(id, egg);
            },
            'vejce-misto': (el) => swap(el.dataset.id, box('[data-ve-places]').dataset.vePlaces)
        };
        return { open, actions };
    };

    return { outOf, lookText, rowHtml, tileHtml, windowHtml, placeHtml, missingText, create };
});
