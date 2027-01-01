// Karetní duel: hrací plocha (docs/sovicka/85-karetni-duel.md, oddíl 85.28). Jen kreslí stav hry a označuje, co jde udělat:
// klepnutí zpracuje ovladač (duel-ui.js), animace duel-pohyb-ui.js, karty skládá duel-karta-ui.js.
// - Rozvržení je navržené pro 360 × 640: soupeř nahoře, jeho pole, uprostřed pařez s Prostředím a Konec tahu, tvé pole, tvůj hrdina
//   s lucernami a dole vějíř ruky (až 7 karet, každá má vidět aspoň 40 px). Vyšší displej přidá velikost karet, nic se neposouvá.
// - Prvky mají jména (data-du) pro hrané lekce (duel-lekce-ui.js): el('konec'), karty a tvorové podle čísla karty (data-u).
// - Překresluje se jen to, co se změnilo (setHtml a syncCards podle klíče), takže obrázky při tahu neblikají.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-portret-ui.js') : root.MudrlantDuelPortret
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelDeska = api;
})(typeof self !== 'undefined' ? self : this, (K, Duel, Karta, Portret) => {
    'use strict';
    const R = K.RULES;
    const { ART, esc, img } = Karta;
    const ME = 0;
    const FOE = 1;
    const FAN_MAX = 5; // tolik karet v ruce je vějíř, víc už dvě řady

    // Portréty hrdinů (duel-portret-ui.js)
    const { FOE_ART, foeArt, heroArt, meFace, foeFace } = Portret;
    // Krátké jméno soupeře do vět ('Oříška hraje'): poslední slovo jména, roboti celé jméno
    // Skutečný hráč (oddíl 98.21) je { human: true, name, hero } a má jen jednu přezdívku
    const foeName = (id) => (id && id.human ? id.name : K.BOTS[id] ? K.BOTS[id].name : 'Soupeř');
    const foeShort = (id) => { const bot = K.BOTS[id]; return id && id.human ? id.name : !bot ? 'Soupeř' : bot.kind === 'les' ? bot.name.split(' ').pop() : bot.name; };
    const chip = (icon, value, label, extra = '') => `<span class="du-chip"${extra} aria-label="${esc(label)}">${icon}<b>${value}</b></span>`;
    const icon = (file, cls = '') => img(`${ART}/${file}.webp`, cls);

    // Lucerny hráče: svítí tolik, kolik zbývá, zhasnuté jsou už utracené, zlaté jsou navíc (správná odpověď, Čtyřlístek)
    const lanterns = (side) => {
        const cap = side.cap;
        const lit = Math.max(0, side.mana);
        const out = [];
        for (let i = 0; i < cap; i++) out.push(icon(i < lit ? 'lucerna-sviti' : 'lucerna-zhasnuta', i < lit ? '' : 'du-lamp-off'));
        for (let i = cap; i < lit; i++) out.push(icon('lucerna-zlata', 'du-lamp-extra'));
        return out.join('');
    };

    // Kostra plochy. Rodiči (duel-ui.js) stačí vložit do obsahu aplikace, vrstva je přes celou obrazovku
    const shell = ({ foe, meName, foeName }) => `
        <section class="du" data-duel="hra" aria-label="Karetní duel">
            <div class="du-wrap" data-du-wrap>
                <header class="du-top">
                    <button type="button" class="du-hero du-hero-foe" data-du="souper" data-du-hero="${FOE}">${foeFace(foe, '', { live: true })}${icon('ram-souper', 'du-frame')}<span class="du-hp" data-du-hp="${FOE}"></span></button>
                    <div class="du-info"><p class="du-foe-name">${esc(foeName)}</p><div class="du-chips" data-du-foe-chips></div></div>
                </header>
                <div class="du-row" data-du="pole-souper" data-du-board="${FOE}"></div>
                <div class="du-mid" data-du="stred">
                    <span class="du-ground" aria-hidden="true"></span>
                    <div class="du-turn" data-du-turn></div>
                    <button type="button" class="du-env" data-du="prostredi" data-duel-act="env"></button>
                    <button type="button" class="du-end" data-du="konec" data-duel-act="end"></button>
                    <div class="du-panel" data-du-panel></div>
                </div>
                <div class="du-row du-row-me" data-du="pole" data-du-board="${ME}" data-duel-act="field"></div>
                <footer class="du-me">
                    <button type="button" class="du-hero du-hero-me" data-du="hrdina" data-du-hero="${ME}">${icon('ram-hrac', 'du-frame')}<span data-du-me-face></span><span class="du-hp" data-du-hp="${ME}"></span></button>
                    <div class="du-info"><p class="sr-only">${esc(meName)}</p><div class="du-lamps" data-du="lucerny"></div><div class="du-chips" data-du-me-chips></div></div>
                    <span data-du-clover></span>
                </footer>
                <div class="du-hand" data-du="ruka"></div>
                <div class="du-fx" data-du-fx aria-hidden="true"></div>
                <div class="du-layer" data-du-layer></div>
                <p class="du-pause" aria-hidden="true"><b>Hra stojí</b>Až zvedneš prst, poběží dál</p>
                <button type="button" class="du-round" data-duel-act="menu" data-du="nabidka" aria-label="Nabídka hry"><i data-lucide="x"></i></button>
                <div class="du-layer du-modal" data-du-modal></div>
                <p class="sr-only" data-du-live aria-live="polite"></p>
            </div>
        </section>`;

    const create = ({ renderIcons = () => {}, reduced = () => false } = {}) => {
        let host = null;
        const q = (selector) => (host ? host.querySelector(selector) : null);
        const setHtml = (el, html) => { if (el && el.duHtml !== html) { el.innerHTML = Karta.glueHtml(html); el.duHtml = html; if (html.includes('data-lucide')) renderIcons(el); return true; } return false; };

        // Seznam karet podle klíče (číslo karty u): zůstane prvek i obrázek, mění se jen obsah, který je jiný
        const syncCards = (row, list) => {
            const wanted = new Set(list.map(item => String(item.u)));
            [...row.children].forEach(el => { if (!wanted.has(el.dataset.u)) el.remove(); });
            const old = new Map([...row.children].map(el => [el.dataset.u, el]));
            let next = row.firstElementChild;
            for (const item of list) {
                let el = old.get(String(item.u));
                if (!el) {
                    el = document.createElement('button');
                    el.type = 'button';
                    el.dataset.u = String(item.u);
                    el.dataset.new = '1';
                }
                el.className = item.cls;
                el.setAttribute('aria-label', item.label);
                setHtml(el, item.html);
                if (el === next) next = next.nextElementSibling;
                else row.insertBefore(el, next);
            }
        };

        const boardCard = (st, s, c) => {
            const own = c.card || {};
            const now = s === st.cur && ['topic', 'question'].includes(st.phase); // jen pro odpočet vejce
            const card = { ...c, now, look: own.look, alb: own.alb, ref: own.ref, phase: own.phase, name: own.name, src: own.src, st: own.st, own: own.own, vy: own.vy, sk: own.sk, h: Math.max(0, c.h), atk: Duel.rules.atkOf(st, c) };
            const guard = c.kw.includes('hlidka') && !c.kw.includes('skryty');
            return { u: c.u, cls: `du-c${guard ? ' du-guard' : ''}${Duel.rules.isEgg(c) ? ' du-c-vejce' : ''}${c.op ? ' du-odkryty' : ''}`, label: `${s === FOE ? 'Soupeř: ' : ''}${Karta.labelOf(card, { foe: s === FOE })}`, html: Karta.face(card, { cost: false, states: true, foe: s === FOE }) };
        };

        // Ruka: do FAN_MAX karet vějíř (krok, natočení a zvednutí podle pořadí), víc karet ve dvou řadách nízkých karet, ať je u každé
        // vidět jméno, cena i čísla. Polohy jdou přes proměnné CSS, rozměry karty určuje CSS podle data-rows
        // away = karta, kterou právě nese prst: ostatní se sesunou, jako by v ruce nebyla
        const layoutHand = (row, away = 0) => {
            const cards = [...row.children].filter(el => Number(el.dataset.u) !== away);
            const n = cards.length;
            const two = row.children.length > FAN_MAX; // při tažení se vějíř a řady nepřepínají
            row.dataset.rows = two ? '2' : '1';
            const w = row.clientWidth;
            const cw = cards[0] ? cards[0].offsetWidth : 0;
            const ch = cards[0] ? cards[0].offsetHeight : 0;
            const first = two ? Math.ceil(n / 2) : n;
            cards.forEach((el, i) => {
                const line = i < first ? 0 : 1;
                const count = line ? n - first : first;
                const k = line ? i - first : i;
                const step = two ? cw + 7 : n > 1 ? Math.min(cw * 0.94, (w - cw) / (n - 1)) : 0;
                const t = count > 1 ? (k / (count - 1)) * 2 - 1 : 0;
                el.style.setProperty('--x', `${((w - cw - step * (count - 1)) / 2 + step * k).toFixed(1)}px`);
                el.style.setProperty('--r', `${(two ? 0 : t * Math.min(4, n * 0.9)).toFixed(2)}deg`);
                el.style.setProperty('--y', `${(two ? line * (ch + 7) : t * t * Math.min(6, n * 1.2)).toFixed(1)}px`);
                // Kolik karty zakrývá soused vpravo: jméno a výdrž se posunou do viditelné části
                el.style.setProperty('--cut', `${(!two && i < n - 1 ? Math.max(0, cw - step) : 0).toFixed(1)}px`);
                el.style.zIndex = String(i + 1);
            });
        };

        // --- Kreslení stavu ---
        // ui = { foe (id bota), strip (HTML pásu s posledním tahem soupeře, duel-zaznam-ui.js) }, st = pohled hráče (Duel.view) nebo celý stav
        const paint = (st, ui) => {
            if (!host) return;
            const me = st.p[ME];
            const foe = st.p[FOE];
            const myTurn = st.cur === ME && st.phase !== 'mulligan' && st.phase !== 'over';
            Karta.setHero(me.hero.ref); // korunka na kartě tvora, který je zároveň hrdina
            for (const s of [ME, FOE]) {
                const hp = q(`[data-du-hp="${s}"]`);
                setHtml(hp, `${icon('stat-vydrz')}<b>${Math.max(0, st.p[s].hp)}</b>`);
                hp.dataset.low = st.p[s].hp <= 5 ? '1' : '';
                q(`[data-du-hero="${s}"]`).setAttribute('aria-label', `${s === ME ? 'Tvůj hrdina' : 'Hrdina soupeře'} ${st.p[s].name}, výdrž ${Math.max(0, st.p[s].hp)}`);
                const row = q(`[data-du-board="${s}"]`);
                // Místo otevřené pro taženou kartu (duel-tahani-ui.js) zanikne, jakmile tvor přibude
                if (row.dataset.gap && row.children.length !== st.p[s].board.length) { delete row.dataset.gap; row.style.removeProperty('--uhyb'); }
                syncCards(row, st.p[s].board.map(c => boardCard(st, s, c)));
            }
            setHtml(q('[data-du-me-face]'), meFace(me.hero, '', { live: true }));
            setHtml(q('[data-du-foe-chips]'), chip(icon('lucerna-sviti'), foe.mana, `Lucerny soupeře: ${foe.mana}`, ' data-du="lucerny-souper"')
                + chip(img(`${ART}/rub.webp`), foe.hand.length, `Karty v ruce soupeře: ${foe.hand.length}`, ' data-du="ruka-souper"')
                + chip(`<span class="du-pile">${img(`${ART}/rub.webp`)}</span>`, foe.deck.length, `Karty v balíčku soupeře: ${foe.deck.length}`, ' data-du="balicek-souper"')
                + foe.secrets.map((x, i) => `<button type="button" class="du-secret${x.open ? ' du-secret-open' : ''}" data-duel-act="secret" data-side="${FOE}" data-i="${i}" aria-label="${x.open ? `Odhalená Lest ${esc(Karta.nameOf(x.id))}` : 'Lest, kterou nastražil soupeř'}">${icon('stav-lest')}</button>`).join(''));
            setHtml(q('[data-du="lucerny"]'), `${lanterns(me)}${me.cap || me.mana ? `<b class="du-lamps-n">${me.mana}</b>` : ''}`);
            q('[data-du="lucerny"]').setAttribute('aria-label', `Tvoje lucerny: ${me.mana}`);
            setHtml(q('[data-du-me-chips]'), `<span class="du-chip" data-du="balicek" aria-label="Karty ve tvém balíčku: ${me.deck.length}"><span class="du-pile">${img(`${ART}/rub.webp`)}</span><b>${me.deck.length}</b></span>`
                + `<span class="du-chip" data-du="rady" aria-label="Zbývající rady: ${me.adv}"><i data-lucide="lightbulb"></i><b>${me.adv}</b></span>`
                + `<span class="du-secrets" data-du="lsti">${me.secrets.map((x, i) => `<button type="button" class="du-secret" data-duel-act="secret" data-side="${ME}" data-i="${i}" aria-label="Tvoje Lest ${esc(Karta.nameOf(x.id))}">${icon('stav-lest')}</button>`).join('')}</span>`);
            setHtml(q('[data-du-clover]'), me.clover ? `<button type="button" class="du-clover" data-du="ctyrlistek" data-duel-act="clover" aria-label="Čtyřlístek: jednou za hru dostaneš 1 lucernu navíc">${icon('ctyrlistek')}</button>` : '');
            const env = q('[data-du="prostredi"]');
            setHtml(env, st.env ? `<span class="du-env-card">${Karta.face({ id: st.env.id }, { cost: false, umi: false })}</span>` : '');
            env.classList.toggle('du-env-on', Boolean(st.env));
            env.setAttribute('aria-label', st.env ? `Prostředí ${Karta.nameOf(st.env.id)}` : 'Zatím nikdo nezahrál žádné Prostředí');
            env.disabled = !st.env;
            const hand = q('[data-du="ruka"]');
            // Bonus za správnou odpověď na kartách v ruce: po odpovědi se rozsvítí, nebo zešedne
            const bonus = st.cur === ME && st.phase === 'main' ? (me.correct ? 'on' : 'off') : '';
            syncCards(hand, me.hand.filter(card => card.id).map(card => ({ u: card.u, cls: 'du-h', label: Karta.labelOf(card), html: Karta.face(card, { bonus }) })));
            layoutHand(hand);
            const turnText = st.phase === 'over' ? 'Konec hry' : st.phase === 'mulligan' ? 'Výměna karet' : myTurn ? `Tvůj ${st.n[ME]}. tah` : `Hraje ${foeShort(ui.foe)}`;
            // V mém tahu je místo popisku pás s tím, co udělal soupeř
            setHtml(q('[data-du-turn]'), (myTurn && ui.strip) || `<span class="du-turn-label${myTurn ? ' du-turn-me' : ''}">${esc(turnText)}</span>`);
            host.firstElementChild.dataset.turn = myTurn ? 'me' : 'foe';
        };

        // --- Co jde udělat: označí karty a tvory podle legálních akcí a výběru ---
        // sel = null | { kind: 'hand' | 'board' | 'clover', u }; acts = Duel.legalActions (jen vlastní tah), end = { text, sure }
        // previews = { cíl: { html, text } }: štítek s výsledkem útoku na každém cíli (duel-nahled-ui.js)
        const preview = (el, item) => {
            const old = el.querySelector(':scope > .du-nah');
            if (old && (!item || old.duHtml !== item.html)) old.remove();
            if (!item) { el.removeAttribute('aria-description'); return; }
            el.setAttribute('aria-description', item.text);
            if (old && old.duHtml === item.html) return;
            el.insertAdjacentHTML('beforeend', Karta.glueHtml(item.html));
            el.lastElementChild.duHtml = item.html;
        };
        const mark = (st, { sel = null, acts = [], end = null, locked = false, previews = {} } = {}) => {
            if (!host) return;
            const plays = acts.filter(a => a.type === 'play');
            const attacks = acts.filter(a => a.type === 'attack');
            const canPlay = new Set(plays.map(a => a.u));
            const canHit = new Set(attacks.map(a => a.u));
            const chosen = !sel ? [] : (sel.kind === 'hand' ? plays : sel.kind === 'board' ? attacks : []).filter(a => a.u === sel.u);
            const targets = new Set(chosen.map(a => a.target).filter(t => t !== undefined));
            const wrap = host.firstElementChild;
            wrap.dataset.sel = sel ? sel.kind : '';
            wrap.dataset.locked = locked ? '1' : '';
            host.querySelectorAll('.du-h').forEach(el => {
                const u = Number(el.dataset.u);
                el.classList.toggle('du-can', !locked && canPlay.has(u));
                el.classList.toggle('du-sel', Boolean(sel && sel.kind === 'hand' && sel.u === u));
                el.classList.toggle('du-no', !locked && acts.length > 0 && !canPlay.has(u));
            });
            for (const s of [ME, FOE]) host.querySelectorAll(`[data-du-board="${s}"] .du-c`).forEach(el => {
                const u = Number(el.dataset.u);
                const isTarget = targets.has(u);
                el.classList.toggle('du-can', !locked && s === ME && !sel && canHit.has(u));
                el.classList.toggle('du-sel', Boolean(sel && sel.kind === 'board' && sel.u === u));
                el.classList.toggle('du-target', isTarget);
                el.classList.toggle('du-target-own', isTarget && s === ME);
                preview(el, isTarget && s === FOE ? previews[u] : null);
            });
            q(`[data-du-hero="${FOE}"]`).classList.toggle('du-target', targets.has('hero'));
            preview(q(`[data-du-hero="${FOE}"]`), targets.has('hero') ? previews.hero : null);
            // Karta bez cíle: celé vlastní pole (tvor, vejce) nebo střed (Pomůcka, Prostředí, Lest) svítí jako místo, kam klepnout
            const free = chosen.some(a => a.target === undefined);
            wrap.dataset.drop = free ? (sel && ['tvor', 'vejce'].includes(Duel.rules.kindOf((st.p[ME].hand.find(card => card.u === sel.u) || {}).id)) ? 'field' : 'mid') : '';
            const button = q('[data-du="konec"]');
            const on = Boolean(end) && !locked;
            button.disabled = !on;
            button.dataset.sure = end && end.sure ? '1' : '';
            button.dataset.done = end && end.done ? '1' : '';
            setHtml(button, `<span>${esc(end ? end.text : 'Konec tahu')}</span>`);
        };

        // Pruh uprostřed: vybraná karta s textem a tlačítky, nebo krátká hláška. html '' = schovat
        const panel = (html, tone = '') => {
            const el = q('[data-du-panel]');
            if (!el) return;
            el.dataset.on = html ? '1' : '';
            el.dataset.tone = tone;
            setHtml(el, html);
        };
        const live = (text) => { const el = q('[data-du-live]'); if (el) el.textContent = text; };

        // --- Jména prvků pro návod a animace ---
        // el('ruka'), el('konec'), el('karta', u), el('tvor', u), el('hrdina', side)
        const el = (name, id) => {
            if (!host) return null;
            if (name === 'karta') return q(`.du-h[data-u="${id}"]`);
            if (name === 'tvor') return q(`.du-c[data-u="${id}"]`);
            if (name === 'hrdina' && id !== undefined) return q(`[data-du-hero="${id}"]`);
            return q(`[data-du="${name}"]`);
        };

        const portret = Portret.create(side => el('hrdina', side), { reduced }); // mrkání a výraz po zásahu
        const mount = (container, info) => {
            container.innerHTML = Karta.glueHtml(shell(info));
            host = container;
            portret.start();
            renderIcons(container);
            return container.firstElementChild;
        };
        const unmount = () => { portret.stop(); host = null; };
        const relayout = ({ away = 0 } = {}) => { const hand = q('[data-du="ruka"]'); if (hand) layoutHand(hand, away); };

        return { mount, unmount, paint, mark, panel, live, el, relayout, q, setHtml, mood: portret.mood, root: () => (host ? host.firstElementChild : null), layer: () => q('[data-du-layer]'), modal: () => q('[data-du-modal]'), fx: () => q('[data-du-fx]') };
    };

    return { ME, FOE, FOE_ART, foeArt, foeName, foeShort, heroArt, meFace, foeFace, lanterns, shell, create };
});
