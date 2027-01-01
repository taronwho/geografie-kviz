// Karetní duel: hraní přetažením (docs/sovicka/85-karetni-duel.md, oddíl 85.30). Karta z ruky na pole, Pomůcka na tvora, útok šipkou.
// Klepnutí (výběr a potvrzení v duel-ui.js) zůstává druhou cestou. Obě končí stejnou akcí i stejnou animací (duel-pohyb-ui.js).
// - Gesta: tah nahoru kartu zvedne, tah do strany listuje rukou, podržení na místě ukáže celou kartu (duel-ui.js), klepnutí vybere.
//   Tah z vlastního tvora vede šipku útoku.
// - Kartu nese kopie ve vrstvě efektů, v ruce po ní zůstane mezera. Místa na ploše se změří jednou na začátku tahu, za pohybu se mění
//   jen transform a opacity a rozhodují čisté funkce (decide, nearest, dropOf), které hlídá tests/duel-tahani.test.js.
// - Táhne vždy jen jeden prst. Zrušený dotyk (gesto Zpět, hovor, otočení telefonu, konec tahu) kartu vrátí do ruky a stav hry
//   se nezmění, protože akce se posílá až po puštění na platném místě.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelTahani = api;
})(typeof self !== 'undefined' ? self : this, (Duel, Karta) => {
    'use strict';
    const ME = 0;
    const FOE = 1;
    const WRONG = 'Na tohohle tvora tuhle kartu použít nejde.';
    const WRONG_EGG = 'Na vejce žádná karta nepůsobí.';
    const onField = (id) => ['tvor', 'vejce'].includes(Duel.rules.kindOf(id)); // karta, která po zahrání leží na poli
    const GAP = 5; // mezera mezi tvory na poli (.du-row)
    // Vzdálenosti v bodech: od kdy je to tah, listování rukou, okraj displeje pro gesto Zpět, zvednutí z listování, přesah cíle
    const GESTA = { START: 8, SIDE: 12, EDGE: 20, RAISE: 26, PAD: 14 };

    // --- Rozhodování bez obrazovky ---
    // Co prst dělá: '' = ještě není jasné, 'zvednout', 'vejir', 'sipka', 'nic' (posun, který hře nepatří)
    const decide = ({ kind, dx, dy, x = 100, w = 360 }) => {
        const ax = Math.abs(dx);
        const ay = Math.abs(dy);
        if (Math.hypot(dx, dy) < GESTA.START) return '';
        // Od kraje displeje do strany = gesto Zpět v telefonu
        if (ax > ay * 1.2 && ((x < GESTA.EDGE && dx > 0) || (x > w - GESTA.EDGE && dx < 0))) return 'nic';
        if (kind === 'tvor') return 'sipka';
        if (dy < 0 && ay > ax * 0.6) return 'zvednout';
        if (ax >= GESTA.SIDE) return 'vejir';
        return dy > GESTA.SIDE ? 'nic' : '';
    };
    // Nejbližší místo, do kterého bod padne (s přesahem). places = [{ key, x, y, w, h }], střed a rozměry
    const nearest = (point, places, pad = GESTA.PAD) => {
        let best = null;
        for (const p of places) {
            const dx = Math.abs(point.x - p.x);
            const dy = Math.abs(point.y - p.y);
            if (dx > p.w / 2 + pad || dy > p.h / 2 + pad) continue;
            const d = Math.hypot(dx, dy);
            if (!best || d < best.d) best = { key: p.key, d };
        }
        return best ? best.key : null;
    };
    // Kam karta patří: zone = plocha ('field' pole, 'mid' pařez, 'lest'), targets = platní tvorové, direct = kam ji jde pustit rovnou.
    // Tvor, který působí na vlastního tvora, se pokládá vždy na pole a cíl se vybere potom, ať ho nezvolí náhodné místo puštění
    const planFor = (st, card) => {
        const kind = Duel.rules.kindOf(card.id);
        const targets = Duel.rules.playTargets(st, ME, card).map(c => c.u);
        const own = ['own', 'ownOther'].includes(Duel.rules.playTargetKind(card));
        if (onField(card.id)) return { kind, zone: 'field', targets, direct: own ? [] : targets };
        if (targets.length) return { kind, zone: '', targets, direct: targets };
        return { kind, zone: kind === 'lest' ? 'lest' : 'mid', targets, direct: targets };
    };
    // Co se stane, když prst kartu pustí teď. finger = prst, card = střed nesené karty, zones = { field, mid, lest: { top, bottom }, hand }.
    // act: 'play' (s cílem nebo bez), 'wait' (karta leží na poli a čeká na výběr cíle), 'back' (wrong = tvor, na kterého nepůsobí).
    // free = karta je nad svou plochou, ne nad cílem
    const dropOf = ({ plan, finger, card, places, zones }) => {
        if (finger.y > zones.hand) return { act: 'back' };
        const valid = places.filter(p => plan.direct.includes(p.key));
        const inZone = (p) => Boolean(plan.zone) && p.y >= zones[plan.zone].top && p.y <= zones[plan.zone].bottom;
        const settle = () => (!plan.targets.length ? { act: 'play', free: true } : plan.targets.length === 1 ? { act: 'play', target: plan.targets[0], free: true } : { act: 'wait', free: true });
        for (const p of [finger, card]) {
            const key = nearest(p, valid);
            if (key !== null) return { act: 'play', target: key };
            if (inZone(p)) return settle();
        }
        const wrong = plan.zone ? null : nearest(finger, places) || nearest(card, places);
        return wrong ? { act: 'back', wrong } : { act: 'back' };
    };
    const sameDrop = (a, b) => Boolean(a && b) && a.act === b.act && a.target === b.target && a.free === b.free;

    // ctx: { board, fx, reduced(), can(), state(), aim(výběr | null), whyCard(karta), whyAttack(tvor), whyNot(tvor, cíl), deny(věta),
    //   play(akce, { origin, aimed, begin }) → jestli se akce opravdu stala, nebo 'ceka' (rozhodne server), select(výběr), over(tvor, cíl | null) = na koho míří šipka útoku }
    const create = (ctx) => {
        const { board, fx } = ctx;
        const el = (name, id) => board.el(name, id);
        const wrap = () => board.root();
        const handOf = () => ctx.state().p[ME].hand;
        const mineOf = () => ctx.state().p[ME].board;
        const wrongFor = (u) => (ctx.state().p.some(p => p.board.some(c => c.u === u && Duel.rules.isEgg(c))) ? WRONG_EGG : WRONG);
        let press = null; // prst na kartě, ještě se nerozhodlo
        let drag = null; // { mode: 'karta' | 'vejir' | 'sipka', … }
        let wait = null; // tvor položený na pole, který čeká na výběr cíle
        let homing = []; // karty na cestě zpátky do ruky
        let ended = 0; // kdy skončil tah: klepnutí, které prohlížeč pošle hned po něm, nic neudělá
        let demo = null;

        const setMode = (mode) => { const root = wrap(); if (!root) return; if (mode) root.dataset.tah = mode; else { delete root.dataset.tah; delete root.dataset.over; } };
        const over = (on) => { const root = wrap(); if (root) root.dataset.over = on ? '1' : ''; };
        const mark = (cls, on) => { const root = wrap(); if (root) root.querySelectorAll(`.${cls}`).forEach(x => { if (x !== on) x.classList.remove(cls); }); if (on) on.classList.add(cls); };
        const row = () => el('pole');
        // Řada tvorů uhne doleva o půl karty, na konci se otevře místo. Zavře ho closeGap, nebo board.paint, když tvor přibude
        const openGap = (shift) => { const r = row(); if (r) { r.dataset.gap = '1'; r.style.setProperty('--uhyb', `${(-shift).toFixed(1)}px`); } };
        const closeGap = () => { const r = row(); if (r && r.dataset.gap) r.style.setProperty('--uhyb', '0px'); };

        // --- Změření plochy na začátku tahu ---
        const measure = () => {
            const root = wrap();
            const st = ctx.state();
            const base = board.fx().getBoundingClientRect();
            const field = fx.boxOf(row());
            const mid = fx.boxOf(el('stred'));
            const hand = fx.boxOf(el('ruka'));
            const me = fx.boxOf(root.querySelector('.du-me'));
            const places = [];
            for (const s of [ME, FOE]) for (const c of st.p[s].board) { const box = fx.boxOf(el('tvor', c.u)); if (box) places.push({ key: c.u, side: s, ...box }); }
            const w = (field.h - 6) / 1.4;
            const bottom = field.y + field.h / 2 + 24;
            return {
                x: base.left, y: base.top, w: base.width, h: base.height, places, card: { w, h: w * 1.4 }, shift: (w + GAP) / 2,
                slot: { x: field.x + st.p[ME].board.length * (w + GAP) / 2, y: field.y, w, h: w * 1.4 },
                zones: { field: { top: mid.y, bottom }, mid: { top: mid.y - mid.h / 2 - 8, bottom }, lest: { top: mid.y - mid.h / 2 - 8, bottom: me.y + me.h / 2 }, hand: hand.y - hand.h / 2 + 4 }
            };
        };
        const pointOf = (event, m) => ({ x: event.clientX - m.x, y: event.clientY - m.y });

        // --- Karta v prstech ---
        const cardHtml = (card) => `<span class="du-tah-karta">${Karta.face(card)}</span>`;
        const lift = (u, event) => {
            const node = el('karta', u);
            const card = handOf().find(c => c.u === u);
            const box = fx.boxOf(node);
            if (!node || !card || !box) { drag = null; return; }
            const why = ctx.whyCard(card);
            // Zatřese se i to, co chybí: lucerny, nebo místo na plném poli
            if (why) { drag = { mode: 'nic' }; refuse(node, why, Duel.rules.costOf(card) > ctx.state().p[ME].mana ? el('lucerny') : onField(card.id) ? row() : null); return; }
            const m = measure();
            const plan = planFor(ctx.state(), card);
            const w = node.offsetWidth;
            const copy = fx.add(cardHtml(card), 'du-tah', null, { '--dk-w': `${w}px`, width: `${w}px`, height: `${(w * 1.4).toFixed(1)}px` });
            const spot = fx.add('', `du-slot du-slot-${plan.zone || 'cil'}`, spotOf(plan, m));
            if (spot && plan.zone === 'field') { spot.style.setProperty('width', `${m.slot.w.toFixed(1)}px`); spot.style.setProperty('height', `${m.slot.h.toFixed(1)}px`); }
            drag = { mode: 'karta', u, card, plan, m, copy, spot, w, touch: event.pointerType !== 'mouse', at: { x: box.x, y: box.y, s: 1, r: 0, rx: 0, ry: 0 }, drop: null };
            aimAt(event);
            node.classList.add('du-away');
            board.relayout({ away: u });
            ctx.aim({ kind: 'hand', u });
            setMode(plan.zone || 'cil');
            fx.buzz('snap');
            fx.sound('duel-zvedni');
            loop();
        };
        // Místo, které svítí jako cíl karty bez cíle: konec řady tvorů, pařez, nebo místo na Lsti u hrdiny
        const spotOf = (plan, m) => {
            if (plan.zone === 'field') return m.slot;
            if (plan.zone === 'lest') { const chips = el('lsti'); const box = chips && chips.getBoundingClientRect(); return box ? { x: box.right - m.x + 18, y: box.top - m.y + box.height / 2 } : m.slot; }
            const mid = fx.boxOf(el('stred'));
            return { x: mid.x, y: mid.y };
        };
        // Kde má karta být: nad prstem, ať ji nezakrývá, a u kraje displeje se zastaví. Nad cílem se zmenší, ať je cíl vidět
        const aimAt = (event) => {
            const d = drag;
            const { m } = d;
            d.finger = pointOf(event, m);
            const up = Math.min(1, Math.max(0, (m.zones.hand + 40 - d.finger.y) / 90));
            const small = d.plan.zone ? (m.card.w * 1.12) / d.w : (m.card.w * 0.74) / d.w;
            d.s = 1.16 + (small - 1.16) * up;
            const h = d.w * 1.4 * d.s;
            const y = d.touch ? d.finger.y - h / 2 - 14 : d.finger.y - h * 0.2;
            const half = (d.w * d.s) / 2;
            d.to = { x: Math.max(half - 14, Math.min(m.w - half + 14, d.finger.x)), y: Math.max(h / 2 - 12, y) };
            const next = dropOf({ plan: d.plan, finger: d.finger, card: d.to, places: m.places, zones: m.zones });
            const same = sameDrop(next, d.drop);
            d.drop = next;
            if (same) return;
            over(Boolean(next.free));
            mark('du-hot', next.target === undefined ? null : el('tvor', next.target));
            if (d.plan.zone === 'field') { if (next.free) openGap(m.shift); else closeGap(); }
            if (next.act !== 'back') fx.buzz('snap');
        };
        const place = (d) => {
            const p = d.at;
            d.copy.style.setProperty('transform', `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) perspective(700px) rotateX(${p.rx.toFixed(1)}deg) rotateY(${p.ry.toFixed(1)}deg) rotate(${p.r.toFixed(1)}deg) scale(${p.s.toFixed(3)})`);
        };
        // Karta dohání prst pružně a naklání se podle rychlosti. Při omezení pohybu je přesně tam, kde ji prst drží
        const loop = () => {
            const d = drag;
            let last = performance.now();
            const frame = (now) => {
                if (drag !== d) return;
                if (!ctx.can()) { cancel(); return; }
                const dt = Math.min(48, Math.max(1, now - last));
                last = now;
                if (d.mode === 'sipka') { d.line.to(d.hot || d.finger, now, Boolean(d.hot)); d.raf = requestAnimationFrame(frame); return; }
                const p = d.at;
                if (ctx.reduced()) Object.assign(p, d.to, { s: d.s });
                else {
                    const follow = 1 - Math.exp(-dt / 32);
                    const slow = 1 - Math.exp(-dt / 80);
                    const vx = ((d.to.x - p.x) * follow) / dt;
                    const vy = ((d.to.y - p.y) * follow) / dt;
                    p.x += vx * dt;
                    p.y += vy * dt;
                    p.s += (d.s - p.s) * slow;
                    const tilt = (value, k, max) => Math.max(-max, Math.min(max, value * k));
                    p.ry += (tilt(vx, 16, 24) - p.ry) * slow;
                    p.rx += (tilt(vy, -13, 20) - p.rx) * slow;
                    p.r += (tilt(vx, 6, 9) - p.r) * slow;
                }
                place(d);
                d.raf = requestAnimationFrame(frame);
            };
            d.raf = requestAnimationFrame(frame);
        };
        // Karta nebo tvor, se kterým teď nic dělat nejde: kousek se zvedne, zatřese se a věta řekne proč
        const refuse = (node, why, also) => {
            const rest = getComputedStyle(node).transform;
            const base = rest === 'none' ? '' : rest;
            const at = (x, y) => ({ transform: `translate(${x}px, ${y}px) ${base}` });
            fx.run(node, [at(0, 0), { ...at(0, -20), offset: 0.22 }, { ...at(-7, -20), offset: 0.36 }, { ...at(7, -20), offset: 0.52 }, { ...at(-4, -18), offset: 0.68 }, at(0, 0)], { ms: 460, easing: 'ease-out', soft: true });
            if (also) fx.shake(also, 5, 420);
            fx.sound('duel-nejde');
            fx.buzz('wrong');
            ctx.deny(why);
        };
        // Kopie se pružně vrátí na své místo v ruce a vystřídá ji skutečná karta
        const goHome = (d) => {
            const { copy, u } = d;
            const node = el('karta', u);
            board.relayout();
            const to = fx.boxOf(node);
            const item = { u, done: () => { fx.drop(copy); if (node) node.classList.remove('du-away'); homing = homing.filter(x => x !== item); } };
            if (!node || !to || !copy) { item.done(); return; }
            homing.push(item);
            fx.sound('duel-zpet');
            const w = d.w || node.offsetWidth;
            const home = `translate3d(${to.x.toFixed(1)}px, ${to.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
            const from = copy.style.transform;
            fx.run(copy, [{ transform: from }, { transform: `${home} perspective(700px) rotateX(0deg) rotateY(0deg) rotate(0deg) scale(${(node.offsetWidth / w * 1.05).toFixed(3)})`, offset: 0.72 }, { transform: `${home} perspective(700px) rotateX(0deg) rotateY(0deg) rotate(0deg) scale(${(node.offsetWidth / w).toFixed(3)})` }], { ms: 290, fill: 'forwards' }).then(item.done);
        };
        const flush = () => { for (const item of [...homing]) item.done(); };
        const boxOfDrag = (d) => ({ x: d.at.x, y: d.at.y, w: d.w * d.at.s, h: d.w * 1.4 * d.at.s, r: d.at.r, drop: true });
        const endDrag = () => {
            const d = drag;
            drag = null;
            if (!d) return null;
            cancelAnimationFrame(d.raf);
            mark('du-hot', null);
            mark('du-peek', null);
            mark('du-strelec', null);
            setMode('');
            if (d.spot) fx.fadeOut(d.spot, 140, true);
            if (d.line) d.line.gone();
            return d;
        };
        const dropCard = () => {
            const drop = drag.drop;
            const d = endDrag();
            const back = () => { closeGap(); goHome(d); ctx.aim(null); };
            if (drop.act === 'wait') { hold(d); return; }
            if (drop.act === 'back') {
                back();
                if (drop.wrong) ctx.deny(wrongFor(drop.wrong));
                return;
            }
            // 'ceka' = o kartě rozhodne server (hra proti člověku): zůstane, kde ji prst pustil, dokud hra nezavolá begin(jde hrát)
            const begin = (ok) => { if (ok) fx.drop(d.copy); else back(); };
            const done = ctx.play({ type: 'play', u: d.u, ...(drop.target === undefined ? {} : { target: drop.target }) }, { origin: boxOfDrag(d), begin });
            if (done !== 'ceka') begin(done);
        };

        // --- Tvor na poli čeká, na koho zapůsobí ---
        const hold = (d) => {
            const { m } = d;
            wait = { u: d.u, copy: d.copy, w: d.w, at: { x: m.slot.x, y: m.slot.y, s: m.card.w / d.w, r: 0, rx: 0, ry: 0 } };
            const from = d.copy.style.transform;
            place(wait);
            d.copy.classList.add('du-tah-ceka');
            fx.run(d.copy, [{ transform: from }, { transform: d.copy.style.transform }], { ms: 200 });
            fx.sound('duel-dopad');
            ctx.select({ kind: 'hand', u: d.u });
        };
        // Výběr se změnil: čekající tvor zůstane, jen když je pořád vybraný
        const keep = (sel) => { stopDemo(); if (wait && !(sel && sel.kind === 'hand' && sel.u === wait.u)) release(); };
        const release = () => { const w = wait; wait = null; if (!w) return; closeGap(); w.copy.classList.remove('du-tah-ceka'); goHome(w); };
        // Odkud letí karta u, když ji hra zahraje po výběru cíle (a kopie zmizí)
        const take = (u) => { if (!wait || wait.u !== u) return null; const w = wait; wait = null; fx.drop(w.copy); return { ...boxOfDrag(w), held: true }; };

        // --- Listování rukou: karta pod prstem vykoukne, tahem nahoru se zvedne ---
        // Prst přejel přes hranu karty: jen tiché cvaknutí papíru, při rychlém přejetí ne u každé
        let riffled = 0;
        const riffle = (at) => { if (at - riffled < 70) return; riffled = at; fx.sound('duel-prejeti'); };
        const browse = (event) => {
            const d = drag;
            const p = pointOf(event, d.m);
            const inRow = d.cards.filter(c => Math.abs(c.y - p.y) <= d.rowH / 2 + 4);
            const list = inRow.length ? inRow : d.cards;
            const hit = [...list].reverse().find(c => p.x >= c.x - c.w / 2) || list[0];
            if (hit && hit.u !== d.u) { d.u = hit.u; mark('du-peek', el('karta', hit.u)); fx.buzz('snap'); riffle(event.timeStamp); }
            if (d.y - p.y > GESTA.RAISE) { mark('du-peek', null); lift(d.u, event); } else d.y = Math.max(d.y, p.y);
        };
        const startBrowse = (u, event) => {
            const m = { x: 0, y: 0 };
            const base = board.fx().getBoundingClientRect();
            m.x = base.left;
            m.y = base.top;
            const cards = [...el('ruka').children].map(x => ({ u: Number(x.dataset.u), ...fx.boxOf(x) }));
            drag = { mode: 'vejir', u, m, cards, rowH: cards[0].h, y: pointOf(event, m).y };
            mark('du-peek', el('karta', u));
            browse(event);
        };

        // --- Útok: šipka od tvora k prstu ---
        const startAim = (u, event, card = null) => {
            const node = card ? card.copy : el('tvor', u);
            const from = fx.boxOf(node);
            if (!from) { drag = null; return; }
            const m = measure();
            const st = ctx.state();
            let targets;
            if (card) targets = planFor(st, handOf().find(c => c.u === u)).targets;
            else {
                const c = mineOf().find(x => x.u === u);
                const why = ctx.whyAttack(c);
                if (why) { drag = { mode: 'nic' }; refuse(node, why, null); return; }
                targets = Duel.rules.attackTargets(st, ME, c);
            }
            const hero = { key: 'hero', side: FOE, ...fx.boxOf(el('hrdina', FOE)) };
            drag = { mode: 'sipka', u, parked: Boolean(card), m, targets, places: [...m.places.filter(p => p.key !== u), ...(card ? [] : [hero])], line: fx.aimLine(from, card ? 'help' : 'hit') };
            if (!card) { node.classList.add('du-strelec'); ctx.aim({ kind: 'board', u }); }
            setMode('utok');
            fx.buzz('snap');
            aimLine(event);
            loop();
        };
        const aimLine = (event) => {
            const d = drag;
            d.finger = pointOf(event, d.m);
            const key = nearest(d.finger, d.places.filter(p => d.targets.includes(p.key)));
            if (key === (d.key === undefined ? null : d.key)) return;
            d.key = key;
            d.hot = key === null ? null : d.places.find(p => p.key === key);
            mark('du-hot', key === null ? null : key === 'hero' ? el('hrdina', FOE) : el('tvor', key));
            if (key !== null) fx.buzz('snap');
            if (!d.parked && ctx.over) ctx.over(d.u, key);
        };
        const dropAim = () => {
            const { u, parked, key, finger, places } = drag;
            const miss = key === null || key === undefined ? nearest(finger, places) : null;
            if (miss === null && (key === null || key === undefined)) { endDrag(); if (!parked) ctx.aim(null); return; }
            if (miss !== null) {
                endDrag();
                if (parked) { ctx.deny(wrongFor(miss)); return; }
                ctx.aim(null);
                const mine = places.find(p => p.key === miss).side === ME;
                if (mine) return;
                // Kdo útoku brání: tvorové s Hlídkou se ozvou
                const why = ctx.whyNot(mineOf().find(c => c.u === u), miss);
                const guards = Duel.rules.guardsOf(ctx.state(), FOE).filter(c => c.u !== miss);
                for (const g of guards) { const light = fx.ring(fx.boxOf(el('tvor', g.u)), 'aim'); setTimeout(() => light.gone(), 900); fx.shake(el('tvor', g.u), 4, 360); }
                fx.sound('duel-nejde');
                ctx.deny(why);
                return;
            }
            endDrag();
            if (parked) { ctx.play({ type: 'play', u, target: key }, {}); return; }
            if (!ctx.play({ type: 'attack', u, target: key }, { aimed: true })) ctx.aim(null);
        };

        // --- Události prstu ---
        const down = (event) => {
            ended = 0;
            stopDemo();
            // Druhý prst nic nezahraje, tah prvního běží dál
            if (press || drag) return;
            if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0) || !ctx.can()) return;
            const card = event.target.closest('.du-h[data-u]');
            const mine = card ? null : event.target.closest('[data-du="pole"] .du-c[data-u]');
            const parked = wait && event.target.closest('.du-tah-ceka');
            const node = card || mine || parked;
            if (!node) return;
            flush();
            press = { id: event.pointerId, kind: card ? 'ruka' : 'tvor', u: parked ? wait.u : Number(node.dataset.u), parked: Boolean(parked), x: event.clientX, y: event.clientY };
            // Dotyk drží tenhle prvek i po překreslení jeho obsahu
            try { node.setPointerCapture(event.pointerId); } catch (error) { /* prst už je pryč */ }
        };
        // Vrací true, když si pohyb vzal tah (podržení pro detail se pak zruší)
        const move = (event) => {
            if (drag) {
                if (event.pointerId !== drag.id) return true;
                if (drag.mode === 'karta') aimAt(event); else if (drag.mode === 'vejir') browse(event); else if (drag.mode === 'sipka') aimLine(event);
                if (drag) drag.id = event.pointerId;
                return true;
            }
            if (!press || event.pointerId !== press.id) return false;
            const p = press;
            const what = decide({ kind: p.kind, dx: event.clientX - p.x, dy: event.clientY - p.y, x: p.x, w: window.innerWidth });
            if (!what) return false;
            press = null;
            if (!ctx.can()) return true;
            if (what === 'zvednout') { if (wait) { ctx.aim(null); release(); flush(); } lift(p.u, event); }
            else if (what === 'vejir') { if (wait) { ctx.aim(null); release(); flush(); } startBrowse(p.u, event); }
            else if (what === 'sipka') { if (wait && !p.parked) { ctx.aim(null); release(); } startAim(p.u, event, p.parked ? wait : null); }
            else drag = { mode: 'nic' };
            if (drag) drag.id = event.pointerId;
            return true;
        };
        const up = (event) => {
            if (press && event.pointerId === press.id) press = null;
            if (!drag || event.pointerId !== drag.id) return;
            ended = event.timeStamp;
            if (!ctx.can()) { cancel(); return; }
            if (drag.mode === 'karta') { aimAt(event); dropCard(); }
            else if (drag.mode === 'sipka') { aimLine(event); dropAim(); }
            else if (drag.mode === 'vejir') { const { u } = endDrag(); ctx.select({ kind: 'hand', u }); }
            else endDrag();
        };
        // Přerušený tah: karta zpátky do ruky, nic se nezahraje
        const cancel = () => {
            press = null;
            stopDemo();
            const d = endDrag();
            if (d && d.copy) { closeGap(); goHome(d); }
            if (d && (d.mode === 'karta' || (d.mode === 'sipka' && !d.parked))) ctx.aim(null);
        };
        // Přerušení i s tvorem, který na poli čeká na cíl (otočení displeje, konec tahu)
        const reset = () => { cancel(); if (wait) { ctx.aim(null); release(); } };
        // Odchod z obrazovky nebo konec hry: nic nezůstane viset
        const clear = () => { press = null; stopDemo(); const d = endDrag(); if (d && d.copy) fx.drop(d.copy); if (wait) { fx.drop(wait.copy); wait = null; } flush(); closeGap(); };

        // --- Ukázka gesta: ruka přetáhne kartu na pole. Jen jednou, první dotyk ji ukončí ---
        const showDemo = async (u) => {
            const node = el('karta', u);
            const card = handOf().find(c => c.u === u);
            const from = fx.boxOf(node);
            if (demo || drag || !card || !from) return;
            const m = measure();
            const to = m.slot;
            const w = node.offsetWidth;
            const d = { parts: [] };
            demo = d;
            const add = (html, cls, at, vars) => { const x = fx.add(html, cls, at, vars); d.parts.push(x); return x; };
            const text = add('Přetáhni kartu<br>do pole', 'du-ukazka-text', { x: m.w / 2, y: m.zones.field.top });
            fx.popIn(text, 240, 0.8);
            const slot = add('', 'du-slot du-slot-field', to, { width: `${to.w.toFixed(1)}px`, height: `${to.h.toFixed(1)}px` });
            fx.run(slot, [{ opacity: 0 }, { opacity: 1 }], { ms: 300 });
            openGap(m.shift);
            const at = (x, y, s, o) => ({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${s.toFixed(3)})`, opacity: o, easing: 'ease-in-out' });
            const hand = add('<i data-lucide="hand"></i>', 'du-ukazka-ruka', null);
            if (ctx.reduced()) {
                // Bez pohybu: ruka ukazuje na kartu, místo na poli svítí
                hand.style.setProperty('transform', at(from.x, from.y + 14, 1, 1).transform);
                await fx.wait(5000);
            } else {
                const copy = add(cardHtml(card), 'du-tah du-ukazka', null, { '--dk-w': `${w}px`, width: `${w}px`, height: `${(w * 1.4).toFixed(1)}px` });
                const end = to.w / w;
                const low = to.y + to.h * 0.5;
                for (let i = 0; i < 3 && demo === d; i++) {
                    await Promise.all([
                        fx.run(copy, [at(from.x, from.y, 1, 0), { ...at(from.x, from.y - 14, 1.1, 1), offset: 0.22 }, { ...at(to.x, to.y - 6, end * 1.08, 1), offset: 0.66 }, { ...at(to.x, to.y, end, 1), offset: 0.76 }, { ...at(to.x, to.y, end, 1), offset: 0.88 }, at(to.x, to.y, end, 0)], { ms: 1800, easing: 'linear', fill: 'both' }),
                        fx.run(hand, [at(from.x + 12, from.y + 48, 1.3, 0), { ...at(from.x + 12, from.y + 30, 1, 1), offset: 0.22 }, { ...at(to.x + 12, low, 1, 1), offset: 0.66 }, { ...at(to.x + 12, low + 6, 1.25, 1), offset: 0.76 }, { ...at(to.x + 12, low + 6, 1.25, 1), offset: 0.88 }, at(to.x + 12, low + 6, 1.25, 0)], { ms: 1800, easing: 'linear', fill: 'both' })
                    ]);
                    if (demo === d) await fx.wait(120);
                }
            }
            if (demo === d) stopDemo();
        };
        const stopDemo = () => { const d = demo; if (!d) return; demo = null; closeGap(); for (const x of d.parts) fx.fadeOut(x, 120, true); };

        return {
            down, move, up, cancel, reset, clear, keep, take, showDemo, closeGap,
            active: () => Boolean(drag && drag.mode !== 'nic'),
            waiting: () => (wait ? wait.u : 0),
            // Klepnutí hned po tahu prohlížeč pošle sám, hra ho nesmí brát jako výběr. Klávesnice a čtečky mají detail 0, ty projdou vždy
            swallow: (event) => { const own = Boolean(ended) && event.detail > 0 && event.timeStamp - ended < 400; ended = 0; return own; }
        };
    };

    return { GESTA, WRONG, WRONG_EGG, decide, nearest, planFor, dropOf, create };
});
