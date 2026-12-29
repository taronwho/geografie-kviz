// Karetní duel: přehrání tahu krok za krokem (docs/sovicka/85-karetni-duel.md, oddíl 85.30). Kroky a jejich délky skládá duel-kroky.js
// (jeden krok = jedna příčina), pohyb a efekty kreslí duel-efekty-ui.js, tady je režie: co se kdy ukáže.
// - Soupeřova karta vyletí z jeho ruky do středu, ukáže se velká s větou, co dělá, a pak letí na své místo. Útok: útočník, šipka,
//   výpad, čísla u obou, až potom odchází poražený. Schopnost a Lest: zvýrazněná příčina s popisem, jiskry k cíli, číslo změny.
// - Plocha se překresluje snímky z enginu (repaint), takže se vždy změní jen to, co způsobil právě přehrávaný krok.
// - Vejce (85.34): líhnutí je celé i na mém tahu, protože je to překvapení pro oba. Praskání, skořápky a rozbití kreslí
//   duel-skorapky-ui.js.
// - Moje vlastní akce jedou zkráceně (CASY.MOJE) a karta letí rovnou z ruky, protože hráč ví, co zahrál.
// - tap() dokončí krok, hold(true) ho pozastaví. Při omezení pohybu nic nelétá, pauzy a velká karta zůstávají.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty,
        isNode ? require('./duel-kroky.js') : root.MudrlantDuelKroky,
        isNode ? require('./duel-efekty-ui.js') : root.MudrlantDuelEfekty,
        isNode ? require('./duel-skorapky-ui.js') : root.MudrlantDuelSkorapky,
        isNode ? require('./duel-karta-alba-ui.js') : root.MudrlantDuelAlba
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelPohyb = api;
})(typeof self !== 'undefined' ? self : this, (K, Karta, Texty, Kroky, Efekty, Skorapky, Alba) => {
    'use strict';
    const { ART, esc, img } = Karta;
    const { CASY } = Kroky;

    // ctx: { board, sound, reduced(), speed(), who() → { foe, name, human }, face(strana) → HTML portrétu, renderIcons }
    const create = (ctx) => {
        const board = ctx.board;
        const fx = Efekty.create(ctx);
        const { clock, wait, run, boxOf, add, drop, fadeOut, pop } = fx;
        const egg = Skorapky.create(ctx, { fx, Alba, CASY });
        let paint = () => {};
        let stopped = () => false;
        let fresh = 0; // tvor, který přišel v minulém kroku
        let k = 1; // poměr pauz tohoto kroku (moje vlastní akce jedou rychleji)
        const pause = (n) => wait(n * k);
        const move = (n) => n * (k < 1 ? 0.75 : 1);

        // --- Překreslení na snímek: sousedé se posunou plynule a změněná čísla poskočí ---
        const NUMBERS = '[data-du-hp] b, .du-chip b, .du-lamps-n, .du-c .dk-atk b, .du-c .dk-hp b';
        const numberKey = (el) => { const c = el.closest('.du-c'); const chip = el.closest('[data-du]'); return c ? `${c.dataset.u}${el.closest('.dk-atk') ? 'a' : 'h'}` : el.closest('[data-du-hp]') ? `hp${el.closest('[data-du-hp]').dataset.duHp}` : `${chip ? chip.dataset.du : ''}|${el.className || el.parentElement.className}`; };
        const readNumbers = () => { const map = new Map(); const root = board.root(); if (root) root.querySelectorAll(NUMBERS).forEach(el => map.set(numberKey(el), el.textContent)); return map; };
        // Vrací slib, že nové karty dorazily do ruky (from = odkud letí, jinak z balíčku)
        const repaint = (frame, { hide = [], from = null } = {}) => {
            const root = board.root();
            if (!root || !frame || stopped()) return Promise.resolve();
            const places = new Map([...root.querySelectorAll('.du-c:not([data-front])')].map(el => [el.dataset.u, el.getBoundingClientRect().left]));
            const numbers = readNumbers();
            paint(frame);
            for (const u of hide) { const el = board.el('tvor', u); if (el) el.style.setProperty('opacity', '0'); }
            for (const [u, left] of places) {
                const el = board.el('tvor', u);
                const dx = el ? left - el.getBoundingClientRect().left : 0;
                if (Math.abs(dx) > 2) run(el, [{ transform: `translateX(${dx.toFixed(1)}px)` }, { transform: 'translateX(0)' }], { ms: 260, soft: true });
            }
            root.querySelectorAll(NUMBERS).forEach(el => {
                const was = numbers.get(numberKey(el));
                if (was !== undefined && was !== el.textContent) run(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.75)', offset: 0.3 }, { transform: 'scale(1)' }], { ms: 480, soft: true });
            });
            return newInHand(from);
        };
        const show = (u) => { const el = board.el('tvor', u); if (el) el.style.removeProperty('opacity'); };

        // --- Místa na ploše ---
        const placeOf = (key) => {
            const side = Number(key.slice(1));
            const kind = key[0];
            if (kind === 't') return board.el('tvor', side);
            if (kind === 'h') return board.el('hrdina', side);
            if (kind === 'l') return board.el(side ? 'lucerny-souper' : 'lucerny');
            if (kind === 'r') return board.el(side ? 'ruka-souper' : 'balicek');
            if (kind === 's') return board.q(side ? '[data-du-foe-chips] .du-secret' : '[data-du="lsti"] .du-secret') || board.el(side ? 'ruka-souper' : 'lsti');
            return null;
        };
        const boxAt = (key) => boxOf(placeOf(key));
        const TONES = { hit: 'hit', heal: 'heal', buff: 'buff', down: 'hit', sleep: 'sleep', shield: 'shield', poison: 'poison' };
        const toneOf = (item) => TONES[(item.lines[0] || {}).tone] || 'buff';

        // Čísla změn u cílů, reakce karet a rámečků. home = místa prvků, které jsou zrovna v pohybu (útočník u cíle)
        const popChanges = (step, home = {}) => {
            let hits = 0;
            let heals = 0;
            for (const item of step.changes) {
                const el = placeOf(item.key);
                const box = home[item.key] || boxOf(el);
                if (!box) continue;
                pop(box, item.lines, { key: item.key, fit: item.key[0] === 't' ? box.w + 2 : 0 });
                const main = item.lines[0];
                if (home[item.key]) { if (main.tone === 'hit') hits += 1; } else if (main.tone === 'hit') { hits += 1; fx.shake(el, item.hero ? 8 : 6, item.hero ? 380 : 300); if (item.hero) hurtHero(item.side); }
                else if (main.tone === 'shield' && main.art) fx.crack(box);
                else if (main.tone !== 'down') run(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.07)', offset: 0.35 }, { transform: 'scale(1)' }], { ms: 360, soft: true });
                if (main.tone === 'heal') { heals += 1; if (item.hero) board.mood(item.side, 'stastne', 1400); }
            }
            soundsOf(step).forEach((name, i) => { if (i) wait(i * 170).then(() => playHere(name)); else playHere(name); });
            if (hits) fx.buzz('snap');
        };
        // Co je ze změn slyšet (oddíl 165). Úder karty o kartu a rána do hrdiny mají přednost, kouzlo se ozve po nich, nejvýš dva zvuky
        const BIG_HIT = 5;
        const SOUNDS = { poison: 'duel-jed', sleep: 'duel-spanek', heal: 'duel-leceni', buff: 'duel-posila', shield: 'duel-posila' };
        const soundsOf = (step) => {
            if (step.type === 'konec-posil') return [];
            const strike = step.type === 'uder';
            const list = step.changes.map(item => ({ item, main: item.lines[0] || {} }));
            const target = strike ? list.find(x => x.item.key !== `t${step.u}`) : null;
            const nothing = (x) => x.main.tone === 'shield' && x.main.art === 'efekt-stit';
            const hurt = list.filter(x => x.main.tone === 'hit' || (strike && x.main.tone === 'poison'));
            const lost = Math.max(0, ...hurt.map(x => Number((/^−(\d+)/.exec(x.main.text) || [])[1]) || 0));
            const out = [];
            if (hurt.some(x => x.item.hero)) out.push('duel-hrdina');
            else if (hurt.length && !(target && nothing(target))) out.push(lost >= BIG_HIT ? 'duel-zasah-velky' : 'duel-zasah');
            const saved = list.find(nothing);
            if (saved && !out.length) out.push(/štít zmizel/.test(saved.main.sub || '') ? 'duel-stit' : 'duel-odraz');
            if (strike && !out.length) out.push('duel-odraz');
            for (const { item, main } of list) {
                const name = item.key[0] === 'l' ? 'duel-lucerna' : main.card ? (item.side ? 'duel-lizni' : '') : nothing({ main }) ? '' : SOUNDS[main.tone];
                // Vyložené Prostředí má svůj zvuk místa, posílení tvorů k němu už nezní
                if (name === 'duel-posila' && step.kind === 'prostredi') continue;
                if (name && out.length < 2 && !out.includes(name)) out.push(name);
            }
            return out;
        };
        // Zvuk, který přijde o chvilku později: po odchodu ze hry už ne
        const playHere = (name, side = 0) => { if (name && !stopped()) fx.sound(name, side); };
        // Rozsvícené lucerny na začátku tahu a po správné odpovědi
        const lamps = (step) => { if (step.to.p[step.side].mana > step.was.p[step.side].mana) fx.sound('duel-lucerna', step.side); };
        // Zásah hrdiny: rámeček se zatřese, hrdina chvíli kouká smutně, druhý se zaraduje a kraj plochy krátce zrudne
        const hurtHero = (side) => {
            board.mood(side, 'smutne', 1900);
            board.mood(1 - side, 'stastne', 1300);
            const el = add('', `du-hurt du-hurt-${side}`);
            run(el, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], { ms: 560, soft: true }).then(() => drop(el));
            fx.quake(side === 0 ? 5 : 3, 280);
        };
        // Poražení odcházejí až po číslech: popisek, karta zešedne a rozplyne se v pírka nebo listí. Návrat do ruky letí k ruce.
        // Řada se posune až po téhle funkci, a to teprve, když popisky zmizely: „Poražený“ nesmí ani chvíli stát nad sousedem
        let fallen = {}; // strana → kde stál její poslední poražený tvor, odtud letí jiskry k jejímu hrdinovi
        const leaveField = async (step) => {
            const jobs = [];
            for (const d of step.dead) {
                const el = board.el('tvor', d.u);
                const box = boxOf(el);
                if (!box) continue;
                if (K.SPECIES[d.id]) fallen[d.side] = box;
                el.dataset.front = '1';
                jobs.push(wait(CASY.PORAZENI));
                // Vejce není poražený tvor: rozbije se, skořápky se rozletí a karta hned zmizí
                if (K.EGGS[d.id]) {
                    pop(box, [{ text: 'Rozbité', tone: 'dead' }], { ms: CASY.PORAZENI + 40, key: `t${d.u}`, fit: box.w + 2 });
                    egg.smash(el, playing(unitIn(step, d.u) || d));
                    jobs.push(run(el, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.08)', opacity: 0 }], { ms: 240, fill: 'forwards' }));
                    continue;
                }
                el.classList.add('du-dead');
                pop(box, [{ text: `Poražen${Kroky.sexOf(d.id) === 'f' ? 'á' : Kroky.sexOf(d.id) === 'n' ? 'é' : 'ý'}`, tone: 'dead' }], { ms: CASY.PORAZENI + 40, key: `t${d.u}`, fit: box.w + 2 });
                fx.leave(box, Karta.groupOf(d.id));
                jobs.push(run(el, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-7px) rotate(-3deg) scale(1.03)', opacity: 1, offset: 0.25 }, { transform: 'translateY(26px) rotate(9deg) scale(.62)', opacity: 0 }], { ms: move(CASY.ODCHOD), easing: 'cubic-bezier(.4,0,.7,.6)', fill: 'forwards' }));
            }
            for (const r of step.returned || []) {
                const el = board.el('tvor', r.u);
                const box = boxOf(el);
                const to = r.side ? boxAt('r1') : boxOf(board.el('ruka'));
                if (!box || !to) continue;
                el.dataset.front = '1';
                const path = Efekty.curve(box, to, 0.25);
                jobs.push(run(el, Array.from({ length: 9 }, (x, i) => { const t = i / 8; const p = path(t); return { transform: `translate(${(p.x - box.x).toFixed(1)}px, ${(p.y - box.y).toFixed(1)}px) rotate(${(t * 14).toFixed(1)}deg) scale(${(1 + Math.sin(Math.PI * t) * 0.12 - t * 0.55).toFixed(3)})`, opacity: t > 0.8 ? 0 : 1 }; }), { ms: move(CASY.ODCHOD), easing: 'linear', fill: 'forwards' }));
            }
            for (const b of step.back) {
                const box = boxAt(`t${b.u}`);
                if (!box) continue;
                pop(box, b.lines, { key: `t${b.u}` });
                fx.wave(box, 'L', 1.9, 560);
                jobs.push(pause(CASY.ZMENA));
            }
            if (step.dead.some(d => K.EGGS[d.id])) { fx.sound('duel-rozbite'); fx.buzz('snap'); }
            // Poražené karty se odsunou z pole: moje blíž, soupeřova o kousek později a tišeji
            const gone = [0, 1].filter(side => step.dead.some(d => d.side === side && !K.EGGS[d.id]));
            gone.forEach((side, i) => { if (i) wait(90).then(() => playHere('duel-porazeny', side)); else fx.sound('duel-porazeny', side); });
            if ((step.returned || []).length) fx.sound('duel-zvedni', step.returned[0].side);
            if (step.back.length) fx.sound('duel-leceni');
            await Promise.all(jobs);
            await fx.hush();
        };
        const removeGone = (step) => { for (const x of [...step.dead, ...(step.returned || [])]) { const el = board.el('tvor', x.u); if (el) el.style.setProperty('opacity', '0'); } };
        // Změna čísel, chvíle na přečtení a odchod poražených: společný konec každého kroku
        const outcome = async (step, { hide = [] } = {}) => {
            repaint(step.to, { hide });
            popChanges(step);
            if (step.changes.length) await pause(CASY.ZMENA);
            if (step.dead.length || step.back.length || (step.returned || []).length) { await leaveField(step); removeGone(step); }
            if (step.end !== step.to) await repaint(step.end, { from: handFrom(step) });
        };
        // Karta vrácená do ruky přilétá z pole, ne z balíčku
        const handFrom = (step) => ((step.returned || []).some(x => x.side === 0) ? boxOf(board.el('pole')) : null);
        // Jiskry od příčiny ke všem cílům
        const reach = async (from, step, self = '') => {
            // Cíl přímo pod příčinou jiskry nepotřebuje
            const far = (box) => box && Math.hypot(box.x - from.x, box.y - from.y) > 60;
            const jobs = step.changes.filter(item => item.key !== self && from && far(boxAt(item.key))).map(item => fx.stream(from, boxAt(item.key), { tone: toneOf(item), ms: move(CASY.PAPRSEK), n: step.changes.length > 2 ? 7 : 11 }));
            if (jobs.length) await Promise.all(jobs);
        };

        const unitIn = (step, u) => [step.to, step.was].filter(Boolean).flatMap(st => st.p).flatMap(p => p.board).find(c => c.u === u);

        // --- Velká karta uprostřed ---
        const playing = (card) => { const own = card.card || (Number.isFinite(card.h) ? { id: card.id } : card); return { ...own, id: card.id }; };
        const TIER = (id) => (Karta.tierOf ? Karta.tierOf(id) : '') || 'B';
        const big = async ({ card, side, title, from, hold, line, sound = 'duel-otoc' }) => {
            const known = Boolean(card && card.id);
            const dim = add('', 'du-dim');
            const el = add(`<p class="du-big-title">${ctx.face(side)}<span>${title}</span></p>
                <div class="du-big-card">${known ? Karta.face(playing(card)) : Karta.back()}${known ? `<span class="du-big-back">${Karta.back()}</span>` : ''}</div>
                ${known ? `<p class="du-big-text"><b>${esc(Karta.nameOf(card.id))}</b><span>${esc(line)}</span></p>` : ''}`, `du-big du-big-${side}`);
            if (!el) return null;
            const [head, face] = [el.querySelector('.du-big-title'), el.querySelector('.du-big-card')];
            const text = el.querySelector('.du-big-text');
            run(dim, [{ opacity: 0 }, { opacity: 1 }], { ms: 240 });
            // Karta se cestou otočí lícem nahoru, neznámou Lest soupeř jen vytáhne z ruky
            if (known) wait(40).then(() => playHere(sound, side)); else fx.sound('duel-zvedni', side);
            const flying = fx.flight(face, from, { ms: CASY.PRILET, bow: side ? 0.22 : -0.22, turn: side ? -28 : 28, flip: known ? el.querySelector('.du-big-back') : null });
            if (ctx.reduced() && known) el.querySelector('.du-big-back').remove();
            run(head, [{ transform: 'translateY(-14px) scale(.9)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { ms: 260, delay: CASY.PRILET * 0.45, fill: 'backwards' });
            if (text) run(text, [{ transform: 'translateY(16px) scale(.94)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { ms: 260, delay: CASY.PRILET * 0.6, fill: 'backwards' });
            await flying;
            if (known) fx.wave(boxOf(face), TIER(card.id), 1.25, 520);
            await pause(hold);
            const box = boxOf(face);
            return {
                box,
                // Texty zmizí, karta zůstane viset, dokud nezačne její další let
                texts: () => { fadeOut(dim, 220); run(head, [{ opacity: 1 }, { transform: 'translateY(-10px)', opacity: 0 }], { ms: 160, fill: 'forwards' }); if (text) run(text, [{ opacity: 1 }, { transform: 'translateY(10px)', opacity: 0 }], { ms: 160, fill: 'forwards' }); },
                drop: () => drop(el),
                // Pomůcka a Lest se rozplynou do svého účinku
                dissolve: () => { fx.flash(box, 'efekt-jiskry', box.w * 1.7, 520); return run(face, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.09) rotate(1.5deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(.55) rotate(-4deg)', opacity: 0 }], { ms: move(CASY.ODLET), easing: 'ease-in', fill: 'forwards' }).then(() => drop(el)); }
            };
        };
        // Karta letí na místo target (prvek plochy): na místě se postaví letící kopie a po dosednutí ji vystřídá skutečná karta
        const flyTo = async (html, target, from, options = {}) => {
            const box = boxOf(target);
            if (!box) return null;
            const el = add(html, 'du-fly', { x: box.x - box.w / 2, y: box.y - box.h / 2 }, { '--dk-w': `${box.w.toFixed(1)}px`, width: `${box.w.toFixed(1)}px`, height: `${box.h.toFixed(1)}px` });
            await fx.flight(el, from, typeof options.flip === 'string' ? { ...options, flip: el.querySelector(options.flip) } : options);
            return { el, box };
        };

        // Karta tvora dosedla na pole; legendární tvor má k dopadu ještě vlastní zvuk
        const landed = (id) => { if (TIER(id) === 'L') fx.sound('duel-legenda'); fx.buzz('snap'); };
        // Dopad papíru zazní ve chvíli, kdy se karta dotkne stolu (fx.flight touch)
        const thud = (side, name = 'duel-dopad') => () => playHere(name, side);

        // --- Kroky ---
        const KINDS = {
            // Kdo je na tahu: pruh přes plochu s portrétem
            tah: async (step) => {
                repaint(step.to);
                const foe = step.side === 1;
                fx.sound(foe ? 'duel-souper-tah' : 'duel-muj-tah');
                await fx.banner(`${ctx.face(step.side)}<span>${foe ? `<small>Na tahu je</small><b>${esc(ctx.who().name)}</b>` : '<b>Jsi na tahu</b>'}${foe && ctx.hint && ctx.hint() ? '<em>Klepnutím zrychlíš,<br>podržením zastavíš</em>' : ''}</span>`, foe ? 'du-banner-foe' : 'du-banner-me', CASY.PRUH - 400);
            },
            // Odpověď soupeře: okruh, výsledek a co z něj má
            odpoved: async (step, mine) => {
                // quiet = odpověď skutečného hráče už ukázal panel čekajícího (duel-lide-hra-ui.js)
                if (mine || step.quiet) { repaint(step.to); lamps(step); return; }
                const q = step.was.q && step.was.q.opts ? step.was.q.opts[step.was.q.pick] : null;
                const n = note(1, `${q ? `<small>Otázka: ${esc(q.n)}</small>` : ''}<b>${step.correct ? 'Správná odpověď, má o 1 lucernu víc' : 'Špatná odpověď'}</b>`, step.correct ? 'ok' : 'bad');
                repaint(step.to);
                fx.sound(step.correct ? 'kviz-spravne' : 'kviz-spatne', 1);
                await pause(CASY.HLASKA);
                n.gone();
            },
            lucerny: async (step) => { repaint(step.to); lamps(step); },
            liznuti: async (step) => {
                const arrived = repaint(step.to);
                if (step.side) { fx.sound('duel-lizni', 1); const fly = await flyTo(Karta.back(), board.el('ruka-souper'), boxOf(board.el('balicek-souper')), { ms: move(CASY.LIZNUTI), bow: -0.5, spring: false }); if (fly) drop(fly.el); return; }
                await arrived;
            },
            karta: async (step, mine) => {
                const lest = step.kind === 'lest';
                const handEl = mine ? board.el('karta', step.u) : null;
                const from = (mine ? step.origin || boxOf(handEl) : boxAt('r1')) || boxAt(`h${step.side}`);
                repaint(step.first);
                // Klepnutá karta se zvedne z ruky, kartu puštěnou prstem už zvedl. Lucerny za ni zhasnou
                if (mine && !from.drop) fx.sound('duel-zvedni');
                if (mine && step.first.p[0].mana < step.was.p[0].mana) wait(60).then(() => playHere('duel-lucerna-pryc'));
                let view = null;
                let start = from;
                if (!mine) {
                    const name = esc(ctx.who().name);
                    view = await big({ card: step.card, side: 1, from, hold: lest ? CASY.LEST : CASY.KARTA, title: lest ? `<b>${name}</b> ${Kroky.did(ctx.who(), 'nastražil')} Lest` : `<b>${name}</b> ${Kroky.did(ctx.who(), 'zahrál')} kartu`, line: step.card.id ? Karta.lineOf(playing(step.card), { foe: true }) : '' });
                    if (stopped() || !view) return;
                    start = view.box;
                    view.texts();
                }
                const face = step.card.id ? Karta.face(playing(step.card), { cost: !mine }) : Karta.back();
                if (step.kind === 'tvor' || step.kind === 'vejce') {
                    repaint(step.to, { hide: [step.u, ...step.born.map(x => x.u)] });
                    if (view) view.drop();
                    const target = board.el('tvor', step.u);
                    // Tvor puštěný prstem je už skoro na místě: jen dosedne
                    const isEgg = step.kind === 'vejce';
                    const fly = await flyTo(isEgg ? Karta.face({ ...playing(step.card), eg: 0 }, { cost: false, states: true }) : Karta.face(playing(step.card), { cost: false }), target, start, { ...(start.drop ? { ms: 230, bow: 0.03, turn: start.r } : { ms: move(CASY.ODLET), bow: mine ? 0.14 : -0.14, turn: mine ? 0 : 8 }), touch: thud(step.side) });
                    show(step.u);
                    step.born.forEach(x => show(x.u));
                    if (fly) { drop(fly.el); fx.land(fly.box, TIER(step.card.id), step.to.env && step.to.env.id, target); landed(step.card.id); }
                    popChanges(step);
                    if (isEgg) await egg.wobble(target); // položené vejce se ještě zakolébá
                    if (step.changes.length) await pause(CASY.ZMENA); else await wait(180);
                    if (step.end !== step.to) repaint(step.end);
                    return;
                }
                if (step.kind === 'prostredi') {
                    if (view) view.drop();
                    const fly = await flyTo(face, envSpot(), start, { ms: move(CASY.ODLET), bow: 0.1, touch: thud(step.side) });
                    const tint = add('', `du-tint du-tint-${step.card.id}`);
                    run(tint, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { ms: 1100, soft: true }).then(() => drop(tint));
                    if (fly) { fx.wave(fly.box, 'env', 4.5, 800); fx.sound(`duel-${step.card.id}`); } // nálada místa pod dopadem karty
                    const done = outcome(step);
                    if (fly) drop(fly.el);
                    await done;
                    if (!step.changes.length) await pause(CASY.ZMENA / 2);
                    return;
                }
                if (lest) {
                    repaint(step.to);
                    const icon = [...board.root().querySelectorAll(step.side ? '[data-du-foe-chips] .du-secret' : '[data-du="lsti"] .du-secret')].pop();
                    if (view) view.drop();
                    // Moje Lest se cestou otočí rubem nahoru
                    const front = step.side === 0 ? `<span class="du-big-back">${face}</span>` : '';
                    const fly = await flyTo(`${Karta.back()}${front}`, icon, start, { ms: move(CASY.ODLET), bow: 0.2, spring: false, flip: front ? '.du-big-back' : null, touch: thud(step.side, 'duel-lest'), lead: 200 });
                    if (fly) { drop(fly.el); fx.wave(fly.box, 'lest', 2.2, 520); run(icon, [{ transform: 'scale(.4)' }, { transform: 'scale(1.35)', offset: 0.5 }, { transform: 'scale(1)' }], { ms: 340, soft: true }); }
                    await wait(140);
                    return;
                }
                // Pomůcka: karta se rozplyne a z ní letí jiskry ke každému, koho ovlivní
                let origin = start;
                const spell = step.card.id === 'vichrice' ? 'duel-vichrice' : 'duel-pomucka';
                if (view) { fx.sound(spell); view.dissolve(); }
                else {
                    // Klepnutá Pomůcka přiletí doprostřed, puštěná prstem se rozplyne tam, kde ji prst pustil
                    const spot = start.drop ? null : add('', 'du-spot');
                    const fly = start.drop ? { el: add(face, 'du-fly', { x: start.x - start.w / 2, y: start.y - start.h / 2 }, { '--dk-w': `${start.w.toFixed(1)}px`, width: `${start.w.toFixed(1)}px`, height: `${start.h.toFixed(1)}px` }), box: start }
                        : await flyTo(face, spot, start, { ms: move(CASY.ODLET), bow: 0.12, spring: false });
                    drop(spot);
                    if (fly) {
                        origin = fly.box;
                        await wait(start.drop ? 60 : 170);
                        fx.sound(spell);
                        fx.flash(fly.box, 'efekt-jiskry', fly.box.w * 1.9, 520);
                        run(fly.el, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.5) rotate(-4deg)', opacity: 0 }], { ms: 240, fill: 'forwards' }).then(() => drop(fly.el));
                    }
                }
                await wait(90);
                await reach(origin, step);
                await arrive(step, step.born.map(x => x.u), origin);
                if (step.changes.length || step.born.length) await outcome(step);
                else { repaint(step.to); if (!step.stopped) { pop({ ...origin, w: 80, h: 80 }, [{ text: 'Bez účinku', tone: 'shield' }]); await pause(CASY.ZMENA); } if (step.end !== step.to) repaint(step.end); }
            },
            // Vejce se líhne: zakymácí se na svém místě, vyletí doprostřed, praskne, z něj vyjde tvor a jeho karta dosedne na místo vejce
            lihnuti: async (step) => {
                const spot = board.el('tvor', step.u);
                const from = boxOf(spot);
                const unit = step.was.p[step.side].board.find(c => c.u === step.u) || { id: step.egg };
                const foe = step.side === 1;
                const chick = playing(step.card);
                const own = playing(unit);
                // Vlastní karta v běžném stylu neví, kde má vejce, proto se líhne z obrázku podle vzácnosti
                const shell = Alba.isAlbum(own) && !Alba.eggAt(own) ? { id: step.egg } : own;
                const ripe = Number.isFinite(unit.eg) && Texty.hatchTime(unit).ripe;
                const light = fx.ring(from, 'cause');
                fx.sound('duel-prasklina', 1); // zatím jen tlumeně zevnitř
                await egg.wobble(spot, { force: 9, ms: CASY.KYMACENI });
                light.gone();
                if (stopped() || !from) return;
                const dim = add('', 'du-dim du-dim-lih');
                const el = add(`<p class="du-big-title">${ctx.face(step.side)}<span>${foe ? 'Vejce soupeře se líhne' : 'Tvoje vejce se líhne'}</span></p>
                    <div class="du-big-card"><div class="du-lih-vejce">${Karta.face(shell, { cost: false, cracks: true })}</div><div class="du-lih-tvor">${Karta.face(chick, { cost: false })}</div></div>
                    <p class="du-big-text"><b>${esc(Karta.nameOf(chick.id))}</b><span>${esc(Karta.lineOf(step.card, { foe }))}</span></p>`, `du-big du-big-${step.side} du-big-lih`);
                if (!el) return;
                const [head, face, text] = ['.du-big-title', '.du-big-card', '.du-big-text'].map(x => el.querySelector(x));
                const [before, after] = [el.querySelector('.du-lih-vejce'), el.querySelector('.du-lih-tvor')];
                const puk = before.querySelector('.dk-puk, .dk-crack');
                if (puk && !ripe) puk.style.setProperty('opacity', '0');
                spot.style.setProperty('opacity', '0');
                run(dim, [{ opacity: 0 }, { opacity: 1 }], { ms: 240 });
                run(head, [{ transform: 'translateY(-14px) scale(.9)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { ms: 260, delay: CASY.PRILET * 0.3, fill: 'backwards' });
                await fx.flight(face, from, { ms: CASY.PRILET, bow: foe ? 0.12 : -0.12 });
                if (stopped()) return;
                if (ctx.reduced()) {
                    if (puk) puk.style.removeProperty('opacity');
                    await wait(CASY.PUKANI);
                    fx.sound(egg.hatchSound(step.egg));
                    run(before, [{ opacity: 1 }, { opacity: 0 }], { ms: 300, fill: 'forwards' });
                    await run(after, [{ opacity: 0 }, { opacity: 1 }], { ms: 300, fill: 'forwards' });
                } else {
                    const cracked = await egg.crackUp(before, shell, ripe);
                    if (stopped()) return;
                    if (cracked) { const out = egg.burst(cracked, before, after); cracked.clear(); await out; }
                }
                if (stopped()) return;
                // Teprve teď je jasné, kdo to je: nadpis řekne, čí vejce to bylo, a pod kartou je jméno a co tvor umí
                before.remove();
                head.querySelector(':scope > span:last-child').innerHTML = Karta.glueHtml(`Z ${foe ? 'vejce soupeře' : 'tvého vejce'} se ${Kroky.past(Kroky.sexOf(chick.id), 'vylíhl')} <b>${esc(Karta.nameOf(chick.id))}</b>`);
                run(head, [{ transform: 'scale(.94)', opacity: 0.4 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }], { ms: 260 });
                run(text, [{ transform: 'translateY(16px) scale(.94)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { ms: 260, fill: 'forwards' });
                await wait(CASY.VYLIHLY);
                if (stopped()) return;
                const start = boxOf(face);
                fadeOut(dim, 220);
                run(head, [{ opacity: 1 }, { opacity: 0 }], { ms: 160, fill: 'forwards' });
                run(text, [{ opacity: 1 }, { opacity: 0 }], { ms: 160, fill: 'forwards' });
                repaint(step.to, { hide: [step.u] });
                const target = board.el('tvor', step.u);
                const flying = flyTo(Karta.face(chick, { cost: false }), target, start, { ms: CASY.ODLET, bow: foe ? -0.14 : 0.14, touch: thud(step.side) });
                face.style.setProperty('visibility', 'hidden'); // místo zůstane, ať mizející nadpis a text neposkočí
                const fly = await flying;
                show(step.u);
                if (fly) { drop(fly.el); fx.land(fly.box, TIER(chick.id), step.to.env && step.to.env.id, target); landed(chick.id); }
                drop(el);
                popChanges(step);
                await wait(step.changes.length ? CASY.ZMENA : 180);
                if (step.end !== step.to) repaint(step.end);
            },
            mireni: async (step) => {
                const el = board.el('tvor', step.u);
                const from = boxOf(el);
                const to = step.target === 'hero' ? boxAt(`h${1 - step.side}`) : boxAt(`t${step.target}`);
                if (!from || !to) { repaint(step.to); return; }
                // Útok přetažením: šipku právě vedl prst, stačí krátce rozsvítit cíl
                const ready = Boolean(step.aimed);
                const light = fx.ring(from, 'cause');
                if (!ready) run(el, [{ transform: 'scale(1)' }, { transform: `translateY(${step.side ? 5 : -5}px) scale(1.06)`, offset: 0.5 }, { transform: 'scale(1)' }], { ms: move(520) });
                const line = ready ? { gone: () => {} } : fx.arrow(from, to, { ms: move(CASY.MIRENI * 0.62) });
                if (!ready) await pause(CASY.MIRENI * 0.4);
                const aim = fx.ring(to, 'aim');
                if (step.lov) pop(from, [{ text: `+${step.lov} útok`, sub: 'silnější proti tomuto tvorovi', tone: 'buff' }], { up: 10, key: `t${step.u}` });
                repaint(step.to);
                popChanges(step);
                await pause(CASY.MIRENI * (ready ? 0.25 : 0.6) + (step.lov ? 260 : 0));
                line.gone(); light.gone(); aim.gone();
                if (step.dead.length) { await leaveField(step); removeGone(step); }
                if (step.end !== step.to) repaint(step.end);
            },
            uder: async (step) => {
                const el = board.el('tvor', step.u);
                const hero = step.target === 'hero';
                const goal = hero ? board.el('hrdina', 1 - step.side) : board.el('tvor', step.target);
                const a = boxOf(el);
                const b = boxOf(goal);
                if (step.moved && a && b) { const line = fx.arrow(a, b, { ms: 300 }); await pause(420); line.gone(); }
                if (a && b && !ctx.reduced()) {
                    const dx = (b.x - a.x) * 0.74;
                    const dy = (b.y - a.y) * 0.74;
                    const lean = Math.max(-9, Math.min(9, dx / 14));
                    front(el, true);
                    // Nádech dozadu a výpad
                    const lunge = Math.max(240, move(CASY.VYPAD));
                    wait(Math.max(0, lunge - 230 / ctx.speed())).then(() => playHere('duel-utok', step.side));
                    await run(el, [{ transform: 'none' }, { transform: `translate(${(-dx * 0.13).toFixed(1)}px, ${(-dy * 0.13).toFixed(1)}px) rotate(${(-lean * 0.5).toFixed(1)}deg) scale(1.1)`, offset: 0.48, easing: 'cubic-bezier(.7,0,1,.5)' }, { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${lean.toFixed(1)}deg) scale(1.04)` }], { ms: lunge, easing: 'cubic-bezier(.3,0,.4,1)', fill: 'forwards' });
                    const at = { x: (a.x + dx + b.x) / 2, y: (a.y + dy + b.y) / 2, w: b.w, h: b.h };
                    fx.flash(at, 'efekt-zasah', 150, 380);
                    fx.wave({ ...at, w: 60, h: 60 }, 'hit', 2.4, 360);
                    if (!hero) fx.quake(3, 200);
                }
                repaint(step.to);
                popChanges(step, a ? { [`t${step.u}`]: a } : {});
                if (!step.changes.length) pop(b, [{ text: 'Neztrácí nic', tone: 'shield', art: 'efekt-stit' }]);
                if (el && a) {
                    const now = getComputedStyle(el).transform;
                    el.getAnimations().forEach(x => x.cancel());
                    run(el, [{ transform: now === 'none' ? 'none' : now }, { transform: 'translateY(4px) scale(.97)', offset: 0.72 }, { transform: 'none' }], { ms: 300 }).then(() => front(el, false));
                }
                await pause(CASY.ZMENA);
                if (step.dead.length || step.back.length) { await leaveField(step); removeGone(step); }
                if (step.end !== step.to) repaint(step.end);
            },
            // Schopnost tvora: rámeček a popis u příčiny, jiskry k cílům, čísla
            schopnost: async (step) => cause(step, `t${step.u}`),
            vedeni: async (step) => { const box = boxAt(`t${step.u}`); fx.flash(box, 'efekt-jiskry', box ? box.w * 1.8 : 120, 620); await cause(step, `t${step.u}`); },
            prostredi: async (step) => cause(step, ''),
            // Spuštěná Lest se nejdřív ukáže velká, ať je jasné, co se stalo a čí je
            lest: async (step) => {
                const from = boxAt(`s${step.side}`) || boxAt(`h${step.side}`);
                repaint(step.was);
                const view = await big({ card: step.card, side: step.side, from, hold: CASY.KARTA, sound: 'duel-lest-odhal', title: !step.side ? 'Spustila se <b>tvoje Lest</b>' : ctx.who().human ? 'Spustila se <b>soupeřova Lest</b>' : `Spustila se Lest, kterou <b>${esc(ctx.who().name)}</b> ${Kroky.did(ctx.who(), 'nastražil')}`, line: Karta.lineOf(step.card, { foe: step.side === 1 }) });
                if (stopped() || !view) return;
                view.texts();
                view.dissolve();
                await wait(90);
                await reach(view.box, step);
                const born = step.born.map(x => x.u);
                await arrive(step, born, view.box);
                await outcome(step);
                if (!step.changes.length && !born.length) await pause(CASY.ZMENA / 2);
            },
            // Za poražené tvory ztratí výdrž jejich hrdina: jiskry letí z místa, kde tvor stál, a srdce ubude (85.44)
            ztrata: async (step) => {
                await Promise.all(step.changes.map(item => reach(fallen[item.side], { changes: [item] })));
                fallen = {};
                await outcome(step);
            },
            // Správná odpověď: útok všech tvorů na poli naráz stoupne do konce tahu
            posila: async (step) => {
                const n = note(step.side, `<b>Správná odpověď</b>${step.side ? 'Tvorové soupeře' : 'Tvoji tvorové'} teď mají útok o ${step.to.od.atk} vyšší`);
                await outcome(step);
                n.gone();
            },
            'konec-posil': async (step) => {
                if (step.short) { repaint(step.to); popChanges(step); await wait(220); if (step.end !== step.to) repaint(step.end); return; }
                const n = note(step.side, '<b>Útok je zase normální</b>Vyšší byl jen v tomhle tahu');
                await outcome(step);
                n.gone();
            },
            ctyrlistek: async (step) => {
                const n = note(step.side, `<b>Čtyřlístek</b>${step.side ? 'Soupeř má' : 'Máš'} o 1 lucernu víc`);
                const from = step.side ? boxAt('h1') : boxOf(board.el('ctyrlistek')) || boxAt('h0');
                const leaf = add(img(`${ART}/ctyrlistek.webp`), 'du-boom', from, { '--size': '64px' });
                await run(leaf, [{ transform: 'translate(-50%, -50%) scale(.4) rotate(-30deg)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1.3) rotate(8deg)', opacity: 1, offset: 0.6 }, { transform: 'translate(-50%, -50%) scale(1.1)', opacity: 1 }], { ms: move(420) });
                await reach(from, step);
                fadeOut(leaf, 200);
                await outcome(step);
                n.gone();
            },
            unava: async (step) => {
                const n = note(step.side, '<b>Prázdný balíček</b>Hrdina proto ztrácí výdrž');
                await pause(CASY.POPIS);
                await outcome(step);
                n.gone();
            },
            'plna-ruka': async (step) => {
                const n = step.side ? note(1, `<b>Plná ruka</b>Soupeř už má ${K.RULES.HAND_MAX} karet, další se zahodí`) : null;
                repaint(step.to);
                const view = step.side ? null : await big({ card: step.card, side: 0, from: boxOf(board.el('balicek')), hold: CASY.LEST, title: `V ruce máš ${K.RULES.HAND_MAX} karet, <b>tahle se zahodí</b>`, line: Karta.lineOf(step.card) });
                if (view) { view.texts(); fx.sound('duel-zpet'); fx.leave(view.box, ''); await view.dissolve(); } else await pause(CASY.HLASKA);
                if (n) n.gone();
            },
            jine: async (step) => { await outcome(step); }
        };
        // Tvor a jeho řada dopředu, ať při výpadu neletí pod ostatními kartami
        const front = (el, on) => { for (const x of [el, el && el.parentElement]) { if (!x) continue; if (on) x.style.setProperty('z-index', '12'); else x.style.removeProperty('z-index'); } if (el) { if (on) el.dataset.front = '1'; else delete el.dataset.front; } };
        const envSpot = () => board.q('.du-env-card') || board.el('prostredi');
        // Přivolaní tvorové vyskočí z příčiny
        const arrive = async (step, born, from) => {
            if (!born.length) return;
            repaint(step.to, { hide: born });
            await Promise.all(born.map(async (u, i) => {
                const el = board.el('tvor', u);
                const x = step.to.p[0].board.concat(step.to.p[1].board).find(c => c.u === u);
                const fly = x && from ? await flyTo(Karta.face({ id: x.id }, { cost: false }), el, { ...from, w: from.w * 0.4 }, { ms: move(CASY.ODLET), fade: true, touch: i < 2 ? thud(step.side) : null, lead: i ? -30 : 35 }) : null;
                show(u);
                if (fly) { drop(fly.el); fx.land(fly.box, 'B', step.to.env && step.to.env.id); }
            }));
        };
        const cause = async (step, self) => {
            const el = self ? placeOf(self) : board.el('prostredi');
            const box = boxOf(el);
            const cap = Kroky.captionOf(step);
            const light = fx.ring(box, 'cause');
            if (el) run(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.08)', offset: 0.5 }, { transform: 'scale(1)' }], { ms: 460, soft: true });
            const bubble = fx.caption(box, cap, step.side === 1 && self);
            // Schopnost při příchodu: větu hráč právě četl na velké kartě. Bonus se čte celý, protože nastal, jen když soupeř odpověděl správně
            await pause(fresh === step.u && step.side === 1 && step.type !== 'vedeni' ? CASY.POPIS * 0.7 : CASY.POPIS + Math.min(700, cap.text.length * 11));
            if (stopped()) return;
            await reach(box, step, self);
            await arrive(step, step.born.map(x => x.u), box);
            await outcome(step);
            light.gone(); bubble.gone();
        };
        // Nové karty v mojí ruce přiletí z balíčku (nebo z pole, když se tam tvor vrací) jedna po druhé
        const newInHand = async (origin) => {
            const root = board.root();
            const list = root ? [...root.querySelectorAll('.du-h[data-new]')] : [];
            if (!list.length) return;
            const from = origin || boxOf(board.el('balicek'));
            await Promise.all(list.map((el, i) => {
                delete el.dataset.new;
                const to = boxOf(el);
                if (!to || !from) return null;
                wait(i * 90).then(() => playHere('duel-lizni'));
                const rest = getComputedStyle(el).transform;
                const base = rest === 'none' ? '' : rest;
                return run(el, [{ transform: `translate(${(from.x - to.x).toFixed(1)}px, ${(from.y - to.y).toFixed(1)}px) ${base} rotate(-24deg) scale(.24)`, opacity: 0 }, { transform: `translate(${((from.x - to.x) * 0.35).toFixed(1)}px, ${((from.y - to.y) * 0.35 - 46).toFixed(1)}px) ${base} rotate(-8deg) scale(.8)`, opacity: 1, offset: 0.5 }, { transform: `${base} scale(1.05)`, opacity: 1, offset: 0.86 }, { transform: base || 'none', opacity: 1 }], { ms: CASY.LIZNUTI, delay: i * 90, fill: 'backwards' });
            }));
        };
        // Hláška s portrétem uprostřed plochy (odpověď soupeře, únava, Čtyřlístek)
        const note = (side, html, tone = '') => {
            const el = add(`${ctx.face(side)}<span>${html}</span>`, `du-note${tone ? ` du-note-${tone}` : ''}`);
            if (el) el.style.setProperty('top', fx.middle());
            fx.popIn(el, 260, 0.8);
            return { el, gone: () => (el ? fadeOut(el, 160) : null) };
        };

        // Tvor z vejce nebyl v žádném balíčku, takže jeho karta z alba ještě není nakreslená: dokreslí se, než se vylíhne
        const ready = (units) => { if (units.length) Alba.prepare(units.map(playing), { now: true }); };

        // Celá akce: kroky z duel-kroky.js jeden po druhém. onStep(krok) = hlášení pro čtečku, origin = odkud letí moje karta
        // (drop = pustil ji tam prst), aimed = šipku útoku vedl prst
        const play = async (steps, { paint: draw, mine = false, stop = () => false, onStep = null, origin = null, aimed = false } = {}) => {
            paint = draw;
            stopped = stop;
            ready(steps.filter(step => step.type === 'lihnuti').map(step => step.card));
            for (let i = 0; i < steps.length; i++) {
                const step = steps[i];
                if (stop() || !board.root()) return;
                clock.next();
                const own = mine && step.side === 0;
                k = own && !['tah', 'lest', 'lihnuti'].includes(step.type) ? CASY.MOJE : 1;
                const last = i === steps.length - 1;
                if (step.type === 'karta') { step.stopped = Boolean(steps[i + 1] && steps[i + 1].type === 'lest' && steps[i + 1].stops); if (origin && own) step.origin = origin; }
                if (step.type === 'mireni' && aimed && own) step.aimed = true;
                if (onStep) onStep(step);
                try { await KINDS[step.type](step, own); } catch (error) { if (!stop()) throw error; }
                if (stop() || !board.root()) return;
                fresh = step.type === 'karta' ? step.u : 0;
                // Klid mezi kroky. Tiché kroky (lucerny, líznutí) a míření před úderem ho nepotřebují
                const next = steps[i + 1];
                if (!['lucerny', 'liznuti', 'tah', 'odpoved'].includes(step.type) && !(step.type === 'mireni' && next && next.type === 'uder') && !(own && last)) await pause(CASY.KLID);
            }
            clock.next();
        };
        // Klid mezi akcemi soupeře a hláška, že odpovídá: běží ve stejných hodinách, takže jdou pozastavit i přeskočit
        const rest = async (n) => { clock.next(); await wait(n); clock.next(); };
        // Konečný stav po akci: co kroky nepokryly (vyměněné karty na začátku hry), přiletí teď
        const settle = async (frame, draw, stop) => { paint = draw; stopped = stop; clock.next(); await repaint(frame); clock.next(); };

        return {
            play, rest, settle, note, fx, ready,
            tap: () => clock.skip(),
            // hold = prst drží plochu (ukáže se Pozastaveno), pause = nad hrou je otevřené okno
            hold: (on) => { clock.pause(on); const root = board.root(); if (root) root.dataset.paused = on ? '1' : ''; },
            pause: (on) => clock.pause(on),
            isPaused: () => clock.isPaused(),
            clear: () => { fx.clear(); clock.pause(false); const root = board.root(); if (root) root.dataset.paused = ''; }
        };
    };

    return { create };
});
