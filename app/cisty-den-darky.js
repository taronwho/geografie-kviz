// Čistý den: dárky na padácích, část oslavy cisty-den-anim.js (docs/obrazky/89-cisty-den.md). Ve scéně sníh (Vánoce) a v běžném
// druhu padáky (nad Sovím lesem) se tři dárky snesou shora na barevných padácích, které se houpou ve větru; po dosednutí padák
// splaskne a odletí. Dárky pak lákají ke klepnutí (kývají se, září, třpytí, popisek „Klepni na dárek“). Klepnutí dárek rozbalí:
// víko odletí a vyskočí, co v něm je. Odměna se rozdělí do dárků (od schématu 96 peříčka v jednom dárku a každý předmět do Hnízda
// i balíček ve svém, chybějící dárky doplní další díl peříček; samotná peříčka na tři celé díly; u hosta přání, zajímavost a věta
// o přihlášení). Karta Čistý den přijde až po rozbalení všech dárků nebo po „Rozbalit vše“.
// Čisté funkce (rewardList, split, contents, playHtml) testuje tests/cisty-den-anim.test.js, create(c) řídí dárky v okně oslavy.
// Žádné inline styly (CSP): polohy a pohyb dělá Web Animations API a třídy .cdn-* v src/input.css.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.CistyDenDarky = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const ART = 'icons/cisty-den';
    const NEST_ART = 'icons/hnizdo';
    // Druhy oslavy s dárky na padácích
    const KINDS = ['snih', 'padaky'];
    const COUNT = 3;
    const MAX = 5;
    // Barvy dárků a padáků podle pořadí dárku (obrázky icons/cisty-den/darek-<barva>-zavreny|otevreny|viko a padak-<barva>)
    const GIFTS = ['cerveny', 'zeleny', 'modry'];
    const CHUTES = ['zluty', 'cerveny', 'modry'];
    const HINT = 'Klepni na dárek';
    const ALL = 'Rozbalit vše';
    const GUEST = 'Odměny se ukládají po přihlášení.';
    const WISH = { snih: 'Krásné Vánoce', padaky: 'Hezký den' };
    const FACTS = {
        snih: ['První vánoční stromek v Čechách stál v roce 1812 v Libni.', 'Sněhová vločka má skoro vždy šest ramen.', 'Sova slyší myš i pod vrstvou sněhu.', 'Nejvyšší hora Česka je Sněžka, měří 1603 metrů.'],
        padaky: ['Padák nakreslil už Leonardo da Vinci.', 'Sova otočí hlavu až o 270 stupňů.', 'Vltava je nejdelší řeka Česka.', 'Sovy vidí za šera mnohem lépe než lidé.'],
    };
    const BADGE = { wish: 'Přání', fact: 'Zajímavost', note: 'Vzkaz' };

    // ----- Obsah dárků (čisté funkce) -----
    const plural = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
    const feathersText = (n) => `+${n} ${plural(n, 'peříčko', 'peříčka', 'peříček')}`;
    const hash = (text) => { let h = 0; for (const ch of String(text || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
    // Odměna jako seznam: jeden objekt i pole ({ kind: 'feathers', amount }, { kind: 'item', id, n, name, art, label } předmět do Hnízda
    // a { kind: 'pack', title[, egg, look] }), neplatné položky pryč. Obrázek předmětu jen z icons/hnizdo/, vzhled balíčku jen slovo.
    const ITEM_ART = /^icons\/hnizdo\/[a-z0-9-]+\.webp$/;
    const LOOK = /^[a-z0-9-]{1,20}$/;
    const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
    const rewardList = (reward) => (Array.isArray(reward) ? reward : reward ? [reward] : []).flatMap((r) => {
        if (!r || typeof r !== 'object') return [];
        if (r.kind === 'feathers') { const n = Math.round(Number(r.amount)); return n > 0 ? [{ kind: 'feathers', amount: n }] : []; }
        if (r.kind === 'item') {
            const n = Math.round(Number(r.n) || 1);
            const name = text(r.name, 40);
            if (!name || !ITEM_ART.test(String(r.art || '')) || n < 1 || n > 99) return [];
            return [{ kind: 'item', id: text(r.id, 40), n, name, art: r.art, label: text(r.label, 30) }];
        }
        if (r.kind === 'pack') {
            return [{ kind: 'pack', title: text(r.title, 40), ...(r.egg === false ? { egg: false } : {}), ...(LOOK.test(String(r.look || '')) ? { look: r.look } : {}) }];
        }
        return [];
    });
    const feathersOf = (reward) => rewardList(reward).reduce((sum, r) => sum + (r.kind === 'feathers' ? r.amount : 0), 0);
    // Peříčka do dárků: celé díly, součet sedí, větší díl první (30 = 15 + 10 + 5, do dvou dárků 30 = 18 + 12)
    const split = (amount, parts) => {
        const n = Math.max(0, Math.round(Number(amount)) || 0);
        if (!n) return [];
        const k = Math.max(1, Math.min(Math.round(Number(parts)) || 1, n));
        if (k === 1) return [n];
        const shares = k === 2 ? [0.6] : k === 3 ? [1 / 2, 1 / 3] : null;
        let out = null;
        if (shares) {
            out = shares.map(s => Math.round(n * s));
            out.push(n - out.reduce((a, b) => a + b, 0));
        }
        if (!out || out.some(v => v < 1)) out = Array.from({ length: k }, (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0));
        return out;
    };
    // Co je v dárcích: [{ type: 'feathers', amount } | { type: 'item', id, n, name, art, label } | { type: 'pack', title[, egg, look] }
    // | { type: 'wish' | 'fact' | 'note', text }]. opts = { kind, day, note }. Každý předmět ve svém dárku, balíček v prostředním,
    // peříčka v ostatních (díly do počtu tří dárků); bez odměny (host) přání, zajímavost a věta o přihlášení (nebo note, třeba „Odměna
    // se uloží, až bude spojení.“). S odměnou bez peříček doplní chybějící dárky přání a zajímavost.
    const contents = (reward, opts = {}) => {
        const kind = KINDS.includes(opts.kind) ? opts.kind : 'padaky';
        const facts = FACTS[kind];
        const wish = { type: 'wish', text: WISH[kind] };
        const fact = { type: 'fact', text: facts[hash(opts.day) % facts.length] };
        const list = rewardList(reward);
        const feathers = feathersOf(list);
        const packs = list.filter(r => r.kind === 'pack');
        const things = list.filter(r => r.kind === 'item').slice(0, MAX - packs.length - (feathers ? 1 : 0));
        if (!feathers && !packs.length && !things.length) {
            const note = typeof opts.note === 'string' && opts.note.trim() ? opts.note.trim() : GUEST;
            return [wish, fact, { type: 'note', text: note }];
        }
        const total = Math.min(MAX, Math.max(COUNT, packs.length + things.length + (feathers ? 1 : 0)));
        const items = split(feathers, total - packs.length - things.length).map(amount => ({ type: 'feathers', amount }));
        things.forEach(t => items.push({ type: 'item', id: t.id, n: t.n, name: t.name, art: t.art, label: t.label }));
        const mid = Math.ceil(items.length / 2);
        packs.slice(0, total).forEach((p, i) => items.splice(mid + i, 0, { type: 'pack', title: p.title, ...(p.egg === false ? { egg: false } : {}), ...(p.look ? { look: p.look } : {}) }));
        const fill = [wish, fact];
        let front = true;
        while (items.length < COUNT && fill.length) { const f = fill.shift(); if (front) items.unshift(f); else items.push(f); front = !front; }
        return items.slice(0, MAX);
    };
    const itemText = (item) => `${item.name}${item.n > 1 ? ` ${item.n}×` : ''}`;
    const prizeText = (item) => {
        if (item.type === 'feathers') return feathersText(item.amount);
        if (item.type === 'item') return itemText(item);
        if (item.type === 'pack') return `${item.title ? `Balíček karet: ${item.title}` : 'Balíček karet'}${item.egg === false ? ', jen karty do Sbírky' : ''}`;
        return String(item.text || '');
    };
    const ze = (n) => (n === 5 ? 'z' : 'ze');
    const ariaClosed = (i, n) => `Dárek ${i + 1} ${ze(n)} ${n}, rozbalit`;
    const ariaOpen = (item, i, n) => `Dárek ${i + 1} ${ze(n)} ${n}: ${prizeText(item)}`;

    // ----- HTML (h = { esc, img }) -----
    // Šňůry padáku: od lemu vrchlíku k mašli dárku (viewBox 0..100, natažené na prostor mezi vrchlíkem a dárkem)
    const CORDS = '<svg class="cdn-cords" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M5 2L27 100M33 7L43 100M67 7L57 100M95 2L73 100" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
    // Obal balíčku v barvě balíčku (třídy .hn-pack-icon a .hn-pack-tint-<look> z nest-pack.js, src/input.css); bez look původní obal
    const packArt = (item, h, cls) => (item.look
        ? `<span class="hn-pack-icon hn-pack-tint-${h.esc(item.look)} inline-block ${cls}" aria-hidden="true">${h.img(`${NEST_ART}/balicek-obal.webp`, '')}<span class="hn-pack-paint"></span></span>`
        : h.img(`${NEST_ART}/balicek-obal.webp`, cls));
    // Odznak nad rozbaleným dárkem: obrázek toho, co v něm je, vyskočí z dárku (peříčka a předměty s počtem)
    const badgeHtml = (item, h) => {
        if (item.type === 'feathers') return `${h.img(`${NEST_ART}/pericko.webp`, 'cdn-badge-img')}<span>+${item.amount}</span>`;
        if (item.type === 'item') return `${h.img(item.art, 'cdn-badge-img cdn-badge-item')}<span>+${item.n}</span>`;
        if (item.type === 'pack') return `${packArt(item, h, 'cdn-badge-img cdn-badge-pack')}<span>Balíček</span>`;
        return `<span>${h.esc(BADGE[item.type] || '')}</span>`;
    };
    const prizeHtml = (item, h) => {
        if (item.type === 'feathers') {
            return `<div class="cdn-prize" data-cdn-prize="feathers">${h.img(`${NEST_ART}/pericko.webp`, 'cdn-prize-img')}<p class="cdn-prize-big">${h.esc(feathersText(item.amount))}</p></div>`;
        }
        if (item.type === 'item') {
            const label = item.label ? `<span class="cdn-prize-label">${h.esc(item.label)}</span>` : '';
            return `<div class="cdn-prize" data-cdn-prize="item" data-cdn-item="${h.esc(item.id || '')}">${h.img(item.art, 'cdn-prize-img cdn-prize-item')}<p class="cdn-prize-body">${label}<span class="cdn-prize-big">${h.esc(itemText(item))}</span></p></div>`;
        }
        if (item.type === 'pack') {
            const note = item.egg === false ? '<span class="cdn-prize-text">Jen karty do Sbírky</span>' : '';
            const body = item.title ? `<span class="cdn-prize-label">Balíček karet</span><span class="cdn-prize-big">${h.esc(item.title)}</span>${note}` : `<span class="cdn-prize-big">Balíček karet</span>${note}`;
            return `<div class="cdn-prize" data-cdn-prize="pack">${packArt(item, h, 'cdn-prize-img cdn-prize-pack')}<p class="cdn-prize-body">${body}</p></div>`;
        }
        if (item.type === 'wish') return `<div class="cdn-prize" data-cdn-prize="wish"><p class="cdn-prize-wish">${h.esc(item.text)}</p></div>`;
        if (item.type === 'fact') return `<div class="cdn-prize" data-cdn-prize="fact"><p class="cdn-prize-body"><span class="cdn-prize-label">Zajímavost</span><span class="cdn-prize-text">${h.esc(item.text)}</span></p></div>`;
        return `<div class="cdn-prize" data-cdn-prize="note"><p class="cdn-prize-text">${h.esc(item.text)}</p></div>`;
    };
    const total = (items) => items.reduce((sum, item) => sum + (item.type === 'feathers' ? item.amount : 0), 0);
    // Vrstva s dárky (tlačítka, mimo aria-hidden scénu) a panel s počítadlem peříček, popiskem či obsahem a Rozbalit vše
    const playHtml = (items, h) => {
        const n = items.length;
        const gifts = items.map((item, i) => {
            const g = GIFTS[i % GIFTS.length];
            return `<div class="cdn-drop" data-cdn-drop="${i}"><div class="cdn-swing" data-cdn-swing>
                    <span class="cdn-chute" data-cdn-chute aria-hidden="true">${CORDS}${h.img(`${ART}/padak-${CHUTES[i % CHUTES.length]}.webp`, 'cdn-canopy')}</span>
                    <button type="button" class="cdn-gift" data-cdn-gift="${i}" data-type="${item.type}" aria-label="${h.esc(ariaClosed(i, n))}">
                        <span class="cdn-gift-glow" aria-hidden="true"></span>
                        <span class="cdn-gift-art" data-cdn-gift-art aria-hidden="true">${h.img(`${ART}/darek-${g}-otevreny.webp`, 'cdn-gift-open')}${h.img(`${ART}/darek-${g}-zavreny.webp`, 'cdn-gift-closed')}${h.img(`${ART}/darek-${g}-viko.webp`, 'cdn-gift-lid')}</span>
                        <span class="cdn-sparks" aria-hidden="true"><i></i><i></i><i></i></span>
                        <span class="cdn-badge" data-cdn-badge aria-hidden="true">${badgeHtml(item, h)}</span>
                    </button>
                </div></div>`;
        }).join('');
        const chip = total(items) > 0
            ? `<div class="cdn-tray-chip hn-chip" data-cdn-tray-chip>${h.img(`${NEST_ART}/pericko.webp`, 'cdn-chip-img')}<span data-cdn-tray-count class="tabular-nums">+0</span></div>` : '';
        return `<div class="cdn-play" data-cdn-play>
                <div class="cdn-gifts" data-cdn-gifts data-n="${n}">${gifts}</div>
                <div class="cdn-tray-wrap"><div class="cdn-tray hn-panel" data-cdn-tray>${chip}
                    <div class="cdn-tray-msg" data-cdn-msg aria-live="polite"><p class="cdn-hint">${HINT}</p></div>
                    <button type="button" class="cdn-all" data-cdn-all>${ALL}</button>
                </div></div>
            </div>`;
    };

    // ----- Dárky v okně oslavy -----
    // c = { el, items, still, anim(node, frames, opts), later(ms, fn), fx, h, focus(node), onReady(), onAllOpen(), colors }
    const ORDER = [1, 0, 2, 4, 3];
    const FALL = 2100;
    const startOf = (i) => 300 + Math.max(0, ORDER.indexOf(i)) * 330;
    const rand = (a, b) => a + Math.random() * (b - a);
    const box = (node) => { const r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, top: r.top, bottom: r.bottom }; };
    const create = (c) => {
        const { el, items, still, anim, later } = c;
        const qs = (sel) => el.querySelector(sel);
        const qsa = (sel) => Array.from(el.querySelectorAll(sel));
        const n = items.length;
        const drops = qsa('[data-cdn-drop]');
        const buttons = qsa('[data-cdn-gift]');
        const tray = qs('[data-cdn-tray]');
        const chip = qs('[data-cdn-tray-chip]');
        const count = qs('[data-cdn-tray-count]');
        const msg = qs('[data-cdn-msg]');
        const layer = qs('[data-cdn-play]');
        const opened = items.map(() => false);
        let ready = false;
        let finished = false;
        let got = 0;
        const setCount = (v) => { if (count) count.textContent = `+${v}`; };
        // Kdy dosedne poslední dárek (ms od začátku); pak dárky lákají ke klepnutí
        const readyAt = Math.max(...items.map((_, i) => startOf(i))) + FALL + 200;
        const fall = () => {
            const H = root.innerHeight || 800;
            drops.forEach((drop, i) => {
                const t0 = startOf(i);
                const r = box(drop);
                const y0 = -(r.bottom + r.w * 1.9 + 20);
                const sway = (i % 2 ? 1 : -1) * Math.min(36, (root.innerWidth || 400) * 0.07);
                // Snese se rovnoměrně, nad zemí zpomalí a dosedne
                anim(drop, [
                    { offset: 0, transform: `translate(${sway}px, ${y0}px)`, easing: 'linear' },
                    { offset: 0.78, transform: `translate(${-sway * 0.35}px, ${y0 * 0.1}px)`, easing: 'cubic-bezier(.25,.6,.45,1)' },
                    { offset: 1, transform: 'translate(0px, 0px)' },
                ], { duration: FALL, delay: t0, easing: 'linear' });
                // Houpání ve větru kolem vrchlíku
                const swing = drop.querySelector('[data-cdn-swing]');
                const amp = 9 + (i % 3);
                anim(swing, [-amp, amp * 0.8, -amp * 0.65, amp * 0.45, -amp * 0.25, 0].map((deg, k, all) => ({ offset: k / (all.length - 1), transform: `rotate(${deg}deg)`, easing: 'ease-in-out' })), { duration: FALL, delay: t0, easing: 'linear' });
                // Dosednutí: dárek se pruží, padák splaskne a vítr ho odnese
                anim(drop.querySelector('[data-cdn-gift-art]'), [{ transform: 'scale(1, 1)' }, { transform: 'scale(1.12, .86)', offset: 0.35 }, { transform: 'scale(.96, 1.05)', offset: 0.7 }, { transform: 'scale(1, 1)' }], { duration: 380, delay: t0 + FALL - 30, easing: 'ease-out' });
                anim(drop.querySelector('[data-cdn-chute]'), [
                    { offset: 0, transform: 'translate(0, 0) rotate(0deg) scale(1, 1)', opacity: 1 },
                    { offset: 0.3, transform: 'translate(4%, 6%) rotate(7deg) scale(1.08, .5)', opacity: 1 },
                    { offset: 1, transform: `translate(${i % 2 ? -110 : 110}%, -${Math.round(H * 0.05)}px) rotate(${i % 2 ? -30 : 30}deg) scale(.55, .3)`, opacity: 0 },
                ], { duration: 950, delay: t0 + FALL + 40, easing: 'cubic-bezier(.4,0,.6,1)' });
            });
            later(readyAt, setReady);
        };
        const focusables = () => (ready && !finished ? buttons.filter((b, i) => !opened[i]).concat(qs('[data-cdn-all]') || []) : []);
        const focusNext = () => {
            const next = buttons.find((b, i) => !opened[i]);
            c.focus(next || el);
        };
        // Dárky lákají ke klepnutí; fokus na první dárek jen z klávesnice (jinak zůstane na okně, Tab vede na dárky)
        function setReady(byKey) {
            if (ready || c.closed()) return;
            ready = true;
            el.dataset.cdnPhase = 'gifts';
            el.classList.add('cdn-ready');
            if (c.onReady) c.onReady();
            if (byKey === true) focusNext();
            if (!still) anim(tray, [{ opacity: 0, transform: 'translateY(14px) scale(.94)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1.2)' });
        }
        // Peříčka vyletí z dárku do počítadla v panelu a každé přičte svůj díl
        const flyFeathers = (btn, amount, delay) => {
            const base = got;
            got += amount;
            const target = chip && chip.querySelector('img');
            if (still || !target || !layer || typeof document === 'undefined') { setCount(got); return; }
            const from = box(btn);
            const to = box(target);
            const k = Math.min(6, Math.max(3, Math.round(amount / 4)));
            for (let j = 0; j < k; j += 1) {
                const fe = document.createElement('img');
                fe.src = `${NEST_ART}/pericko.webp`;
                fe.alt = '';
                fe.className = 'cdn-fly';
                fe.draggable = false;
                layer.appendChild(fe);
                const s = fe.offsetWidth || 30;
                const x0 = from.x - s / 2 + rand(-from.w * 0.22, from.w * 0.22);
                const y0 = from.top + from.h * 0.2 - s / 2;
                const x1 = to.x - s / 2, y1 = to.y - s / 2;
                const mx = (x0 + x1) / 2 + rand(-50, 50), my = Math.min(y0, y1) + (Math.max(y0, y1) - Math.min(y0, y1)) * 0.35;
                const t = delay + j * 90;
                anim(fe, [
                    { offset: 0, transform: `translate(${x0}px, ${y0}px) scale(.4) rotate(0deg)`, opacity: 0 },
                    { offset: 0.18, transform: `translate(${x0}px, ${y0 - 34}px) scale(1) rotate(-22deg)`, opacity: 1 },
                    { offset: 0.6, transform: `translate(${mx}px, ${my}px) scale(.9) rotate(16deg)`, opacity: 1 },
                    { offset: 1, transform: `translate(${x1}px, ${y1}px) scale(.55) rotate(0deg)`, opacity: 0.3 },
                ], { duration: 900, delay: t, easing: 'linear', fill: 'backwards' });
                later(t + 900, () => {
                    fe.remove();
                    setCount(base + Math.round((amount * (j + 1)) / k));
                    if (chip) anim(chip, [{ transform: 'scale(1)' }, { transform: 'scale(1.14)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 240, fill: 'none' });
                });
            }
        };
        const finish = () => {
            finished = true;
            if (tray) tray.dataset.done = '1';
            c.focus(el);
            later(still ? 1300 : 1600, () => { if (c.onAllOpen) c.onAllOpen(); });
        };
        // Rozbalení: dárek se natřese, víko odletí, vyskočí odznak obsahu, v panelu je celý obsah (peříčka odletí do počítadla).
        // byKey: rozbaleno z klávesnice (Enter, mezerník), fokus přejde na další nerozbalený dárek
        const open = (i, byKey) => {
            if (!ready || finished || opened[i] || !buttons[i]) return;
            opened[i] = true;
            const btn = buttons[i];
            const item = items[i];
            btn.dataset.open = '1';
            btn.setAttribute('aria-label', ariaOpen(item, i, n));
            btn.tabIndex = -1;
            const T = still ? 0 : 260;
            const show = () => { if (msg) msg.innerHTML = prizeHtml(item, c.h); };
            if (still) show();
            else {
                const art = btn.querySelector('[data-cdn-gift-art]');
                const lid = btn.querySelector('.cdn-gift-lid');
                const dir = i === 0 ? -1 : i === n - 1 ? 1 : (i % 2 ? 1 : -1);
                anim(art, [{ transform: 'rotate(0deg) scale(1)' }, { transform: 'rotate(-8deg) scale(1.05)', offset: 0.3 }, { transform: 'rotate(7deg) scale(1.05)', offset: 0.65 }, { transform: 'rotate(0deg) scale(1)' }], { duration: T, fill: 'none', easing: 'ease-in-out' });
                anim(btn.querySelector('.cdn-gift-closed'), [{ opacity: 1 }, { opacity: 1, offset: 0.97 }, { opacity: 0 }], { duration: T, easing: 'linear' });
                anim(lid, [
                    { offset: 0, opacity: 1, transform: 'translate(0, 0) rotate(0deg)' },
                    { offset: 0.42, opacity: 1, transform: `translate(${dir * 28}%, -85%) rotate(${dir * 28}deg)` },
                    { offset: 1, opacity: 0, transform: `translate(${dir * 80}%, -20%) rotate(${dir * 75}deg)` },
                ], { duration: 820, delay: T, easing: 'cubic-bezier(.25,.7,.45,1)' });
                anim(btn.querySelector('[data-cdn-badge]'), [{ transform: 'translateY(70%) scale(.3)', opacity: 0 }, { transform: 'translateY(-14%) scale(1.15)', opacity: 1, offset: 0.65 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: 520, delay: T, easing: 'cubic-bezier(.2,.8,.3,1)' });
                later(T, () => {
                    show();
                    const content = msg && msg.firstElementChild;
                    if (content) anim(content, [{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'scale(1.04)', offset: 0.7 }, { opacity: 1, transform: 'scale(1)' }], { duration: 340, easing: 'ease-out', fill: 'none' });
                    if (c.fx) { const b = box(btn); c.fx.confetti(b.x, b.top + b.h * 0.25, c.colors, 26); }
                });
            }
            if (item.type === 'feathers') flyFeathers(btn, item.amount, T + 120);
            if (opened.every(Boolean)) finish();
            else if (byKey === true) focusNext();
            else if (document.activeElement === btn) c.focus(el);
        };
        const openAll = () => {
            if (!ready || finished) return;
            const left = buttons.map((b, i) => i).filter(i => !opened[i]);
            left.forEach((i, k) => {
                if (still || k === 0) open(i, false);
                else later(k * 280, () => open(i, false));
            });
        };
        // Přeskočení pádu: dárky rovnou stojí (animace pádu už skončily), hned lákají ke klepnutí
        const land = (byKey) => setReady(byKey);
        return { fall, land, ready: () => setReady(false), open, openAll, focusables, readyAt, get isReady() { return ready; }, get total() { return total(items); } };
    };

    return { KINDS, COUNT, GIFTS, CHUTES, HINT, ALL, GUEST, WISH, FACTS, FALL, rewardList, feathersOf, split, contents, itemText, prizeText, ariaClosed, ariaOpen, badgeHtml, prizeHtml, packArt, playHtml, create, startOf };
});
