// Karetní duel: výběr hrdiny a co hrdina ovlivňuje (docs/sovicka/85-karetni-duel.md, oddíl 85.38).
// - Okno Tvůj hrdina: nahoře velký portrét a tři řádky s hodnotami právě vybraného tvora (výdrž, rady, obory), pod nimi všichni
//   vylíhlí tvorové hráče. Klepnutí na tvora hodnoty hned přepne, platí až tlačítko Vybrat. Volba je jen pro duel, parťák v Hnízdě
//   zůstává (pickOf v duel-hnizdo.js) a rozehraná hra i odveta mají svého hrdinu dál.
// - Nic se neposouvá: velikost dlaždic počítá tiles podle místa, a když by byly moc malé, listuje se po stránkách.
// - rowsHtml (stejné tři řádky) používá i klepnutí na vlastního hrdinu ve hře (duel-ui.js) a návod (duel-navod-ui.js).
// - Kdo nemá z koho vybírat (žádný nebo jediný tvor), vidí v okně jen vysvětlení.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty,
        isNode ? require('./duel-hnizdo.js') : root.MudrlantDuelHnizdo,
        isNode ? require('./duel-portret-ui.js') : root.MudrlantDuelPortret,
        isNode ? require('./duel-mrizka-ui.js') : root.MudrlantDuelMrizka
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelHrdina = api;
})(typeof self !== 'undefined' ? self : this, (Karta, Texty, Hnizdo, Portret, Mrizka) => {
    'use strict';
    const { ART, esc, img } = Karta;
    const ICONS = { vydrz: img(`${ART}/stat-vydrz.webp`), rady: '<i data-lucide="lightbulb"></i>', obory: '<i data-lucide="book-open"></i>' };

    // --- Kousky pro ostatní obrazovky ---
    // Co hrdina ovlivňuje: tři řádky s hodnotou a jednou větou
    const rowsHtml = (hero) => `<ul class="hr-rows">${Texty.heroRows(Hnizdo.heroStats(hero)).map(row => `<li data-hr-row="${row.id}"><span class="hr-icon">${ICONS[row.id]}</span><span><b>${esc(row.title)}</b>${esc(row.text)}</span></li>`).join('')}</ul>`;
    const HEAD = 'Co hrdina ovlivňuje';
    const infoHtml = (hero) => `<section class="hr-info"><h3>${HEAD}</h3>${rowsHtml(hero)}</section>`;
    // Portrét v rámu s výdrží, stejný jako na ploše
    const portraitHtml = (hero) => `<span class="du-hero du-hero-me">${img(`${ART}/ram-hrac.webp`, 'du-frame')}${Portret.meFace(hero)}<span class="du-hp">${img(`${ART}/stat-vydrz.webp`)}<b>${hero.hp}</b></span></span>`;

    // --- Dlaždice tvorů: všichni najednou co největší, a když by byli menší než MIN, po stránkách ---
    const GAP = 7;
    const MIN = 58;
    const MAX = 100;
    const TEXT = 45; // jméno, čísla a okraje pod portrétem
    const HINT = 24; // řádek s návodem nad dlaždicemi
    const PAGER = 50; // totéž se šipkami
    const tall = (w) => Math.round(w * 0.74) + TEXT;
    const fits = (size, gap, room) => Math.max(1, Math.floor((room + gap) / (size + gap)));
    const tiles = (count, width, height) => {
        for (let w = MAX; w >= MIN; w--) {
            const cols = Math.min(count, fits(w, GAP, width));
            const rows = Math.ceil(count / cols);
            if (cols * w + (cols - 1) * GAP <= width && rows * tall(w) + (rows - 1) * GAP <= height - HINT) return { cols, rows, w, h: tall(w), per: count, pages: 1 };
        }
        const cols = fits(MIN, GAP, width);
        const rows = fits(tall(MIN), GAP, height - PAGER);
        // Zbylou šířku i výšku dlaždice využijí
        let w = MIN;
        while (w < MAX && cols * (w + 1) + (cols - 1) * GAP <= width && rows * tall(w + 1) + (rows - 1) * GAP <= height - PAGER) w += 1;
        return { cols, rows, w, h: tall(w), per: cols * rows, pages: Math.ceil(count / (cols * rows)) };
    };

    const tileHtml = (hero, { on, partner }) => {
        const { hp, advice } = Hnizdo.heroStats(hero);
        return `<button type="button" class="hr-one" role="radio" aria-checked="${on}" data-duel-act="hrdina-kdo" data-id="${esc(hero.ref)}" aria-label="${esc(`${hero.name}, výdrž ${hp}, ${Texty.rady(advice)} za hru${partner ? ', tvůj parťák z Hnízda' : ''}`)}">
            ${Portret.meFace(hero, 'du-mini')}<b>${esc(hero.name)}</b><span class="hr-nums" aria-hidden="true"><i>${ICONS.vydrz}${hp}</i><i>${ICONS.rady}${advice}</i></span>${partner ? '<em aria-hidden="true">Parťák</em>' : ''}</button>`;
    };
    // Věta pod jménem: odkud hrdina je a že volba Hnízdo nemění. first = hrdina bez volby (parťák, nebo Mudrlant)
    const whoText = (hero, first, count) => {
        if (!hero.ref) return count > 1 ? 'Hraje za tebe, když nemáš parťáka.' : 'Hraje za tebe, dokud se ti v Hnízdě nevylíhne tvor.';
        if (hero.ref === first.ref) return 'Tvůj parťák z Hnízda';
        return `Jen pro duel. ${first.ref ? `Parťákem v Hnízdě zůstane ${first.name}.` : 'V Hnízdě se nic nezmění.'}`;
    };
    const headHtml = (hero, list) => `${portraitHtml(hero)}<div class="hr-who"><p>Tvůj hrdina</p><h2>${esc(hero.name)}</h2><small>${esc(whoText(hero, list[0], list.length))}</small></div>`;
    const windowHtml = (list, hero) => {
        const more = list.length > 1;
        return `<div class="hr${more ? ' hr-pick' : ''}" data-duel-hrdina>
            <header class="hr-head" data-hr-head>${headHtml(hero, list)}</header>
            <button type="button" class="nv-x hr-x" data-duel-act="close" aria-label="Zavřít"><i data-lucide="x"></i></button>
            <section class="hr-info"><h3>${HEAD}</h3><div data-hr-rows>${rowsHtml(hero)}</div></section>
            ${more ? `<div class="hr-list" data-hr-list role="radiogroup" aria-label="Kdo bude tvůj hrdina"></div>
            <div class="dv-actions"><button type="button" class="dv-go" data-duel-act="hrdina-ok">Vybrat</button></div>`
        : `<p class="du-box-note">${hero.ref ? 'Až budeš mít víc tvorů, půjde tady hrdina změnit.' : 'Každý vylíhlý tvor může být hrdinou místo Mudrlanta.'}</p>
            <button type="button" class="dv-go dv-go-light" data-duel-act="close">Zavřít</button>`}
        </div>`;
    };
    // Tlačítko na výběru soupeře. Kdo nemá z koho vybírat, dostane jen vysvětlení
    const buttonHtml = (many) => `<button type="button" class="dv-link hr-change" data-duel-act="hrdina">${many ? '<i data-lucide="repeat"></i>Změnit' : '<i data-lucide="info"></i>Co umí'}</button>`;

    // ctx: { nestState(), today(), getHero() = uložená volba, setHero(id) = uložit ('' = parťák), changed() = překreslit obrazovku,
    //   openBox(html, popisek), closeBox(), renderIcons, sound(jméno), motion (duel-mrizka-ui.js create) }
    const create = (ctx) => {
        let list = [];
        let at = ''; // na koho hráč klepnul
        let page = 0;
        let grid = null;
        const root = () => document.querySelector('[data-duel-hrdina]');
        const heroAt = () => list.find(hero => hero.ref === at) || list[0];
        const many = () => Hnizdo.heroes(ctx.nestState(), ctx.today()).length > 1;
        const put = (el, html) => { el.innerHTML = Texty.glueHtml(html); ctx.renderIcons(el); };

        const drawTiles = () => {
            const el = root() && root().querySelector('[data-hr-list]');
            if (!el || !grid) return;
            const shown = list.slice(page * grid.per, (page + 1) * grid.per);
            const arrow = (step, icon, label) => `<button type="button" class="hr-arrow" data-duel-act="hrdina-strana" data-step="${step}" aria-label="${label}"${page + step < 0 || page + step >= grid.pages ? ' disabled' : ''}><i data-lucide="${icon}"></i></button>`;
            put(el, `${grid.pages > 1 ? `<nav class="hr-pager" aria-label="Stránky tvorů">${arrow(-1, 'chevron-left', 'Předchozí tvorové')}<span>Klepni na tvora<b>Strana ${page + 1} z ${grid.pages}</b></span>${arrow(1, 'chevron-right', 'Další tvorové')}</nav>` : '<p class="hr-hint">Klepni na tvora a nahoře uvidíš, co se změní.</p>'}
                <div class="hr-tiles">${shown.map(hero => tileHtml(hero, { on: hero.ref === at, partner: hero === list[0] && Boolean(hero.ref) })).join('')}</div>`);
            for (const [name, value] of [['--hr-w', `${grid.w}px`], ['--hr-h', `${grid.h}px`], ['--hr-cols', grid.cols]]) el.style.setProperty(name, value);
            // Jméno se do dlaždice vejde vždycky celé: menším písmem, nebo ve dvou řádcích
            el.querySelectorAll('.hr-one > b').forEach(name => {
                const { size, two } = Mrizka.nameFit(name.textContent.trim(), grid.w);
                name.style.setProperty('--fs', `${size.toFixed(2)}px`);
                name.classList.toggle('hr-two', two);
            });
        };
        // Řádky mají pořád stejnou výšku (nejvyšší ze všech tvorů), ať se dlaždice po klepnutí neposunou
        const layout = () => {
            const box = root();
            const el = box && box.querySelector('[data-hr-list]');
            if (!el) return;
            const rows = box.querySelector('[data-hr-rows]');
            rows.style.setProperty('--hr-rows', '0px');
            const heights = [...new Set(list.map(hero => Texty.glueHtml(rowsHtml(hero))))].map(html => { rows.innerHTML = html; return rows.offsetHeight; });
            rows.style.setProperty('--hr-rows', `${Math.max(...heights)}px`);
            put(rows, rowsHtml(heroAt()));
            grid = tiles(list.length, el.clientWidth, el.clientHeight);
            page = Math.max(0, Math.floor(list.indexOf(heroAt()) / grid.per));
            drawTiles();
        };
        const turn = (step) => { if (!grid || page + step < 0 || page + step >= grid.pages) return; page += step; drawTiles(); };
        const swipe = (el) => {
            let from = null;
            el.addEventListener('pointerdown', (event) => { from = [event.clientX, event.clientY]; });
            el.addEventListener('pointerup', (event) => {
                const [dx, dy] = from ? [event.clientX - from[0], event.clientY - from[1]] : [0, 0];
                from = null;
                if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
            });
            el.addEventListener('pointercancel', () => { from = null; });
        };

        const open = () => {
            const state = ctx.nestState();
            list = Hnizdo.heroes(state, ctx.today());
            at = Hnizdo.heroFromNest(state, ctx.today(), ctx.getHero()).ref;
            ctx.openBox(windowHtml(list, heroAt()), 'Tvůj hrdina');
            const box = root();
            if (!box) return;
            box.closest('.du-box').classList.add('hr-box');
            if (list.length > 1) { box.closest('.du-box').classList.add('hr-box-full'); layout(); swipe(box.querySelector('[data-hr-list]')); }
        };
        const choose = (id) => {
            const box = root();
            if (!box || id === at || !list.some(hero => hero.ref === id)) return;
            at = id;
            put(box.querySelector('[data-hr-head]'), headHtml(heroAt(), list));
            put(box.querySelector('[data-hr-rows]'), rowsHtml(heroAt()));
            box.querySelectorAll('.hr-one').forEach(el => el.setAttribute('aria-checked', String(el.dataset.id === id)));
            ctx.sound('snap');
            ctx.motion.pop(box.querySelector('.du-hero'));
            box.querySelectorAll('[data-hr-row]').forEach((row, i) => ctx.motion.run(row, [{ transform: 'translateX(14px)', opacity: 0.2 }, { transform: 'none', opacity: 1 }], 200, { delay: i * 45, fill: 'backwards' }));
        };
        const confirm = () => {
            ctx.setHero(Hnizdo.pickOf(ctx.nestState(), at));
            ctx.closeBox();
            ctx.changed();
        };
        const actions = {
            hrdina: () => open(),
            'hrdina-kdo': (el) => choose(el.dataset.id),
            'hrdina-strana': (el) => turn(Number(el.dataset.step)),
            'hrdina-ok': () => confirm()
        };
        return { actions, many, relayout: layout, isOpen: () => Boolean(root()) };
    };

    return { HEAD, rowsHtml, infoHtml, portraitHtml, tiles, tileHtml, whoText, windowHtml, buttonHtml, create };
});
