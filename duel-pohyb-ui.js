// Karetní duel: animace a zvuky podle událostí enginu (docs/sovicka/85-karetni-duel.md, oddíl 85.28).
// Engine vrací celou akci najednou (nový stav a seznam událostí), tady se z ní stane krátký děj: ukázka karty soupeře, výpad
// útočníka, překreslení na nový stav (poražení chvíli zůstanou jako duchové), zásahy, posily, návraty domů.
// - Jen transform a opacity přes Element.animate. Při omezení pohybu se nic nehýbe: čísla se jen ukážou a zmizí.
// - speed = násobek délek (testy ho zkrátí), cancelled() = hra se mezitím zavřela, zbytek děje se přeskočí.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelPohyb = api;
})(typeof self !== 'undefined' ? self : this, (K, Karta) => {
    'use strict';
    const { ART, esc, img } = Karta;
    const signed = (n) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);

    // Co se u události ukáže nad prvkem: { text, tone, art }. null = událost nemá vlastní popisek
    const labelFor = (e) => {
        if (e.type === 'hit') {
            if (e.ocas) return { text: 'Ocas', tone: 'shield', art: 'efekt-stit' };
            if (e.jed && !e.n) return { text: 'Hořká kapka', tone: 'poison', art: 'efekt-dym' };
            if (!e.n) return { text: 'Pancíř', tone: 'shield', art: 'efekt-stit' };
            return { text: signed(-e.n), tone: 'hit', art: e.hero ? 'efekt-zasah' : e.kind === 'boj' ? 'efekt-drap' : 'efekt-zasah' };
        }
        if (e.type === 'heal') return { text: `+${e.n}`, tone: 'heal', art: 'efekt-leceni' };
        if (e.type === 'buff') return { text: [e.a ? `${signed(e.a)} útok` : '', e.h ? `${signed(e.h)} výdrž` : ''].filter(Boolean).join(', '), tone: 'buff', art: '' };
        if (e.type === 'freeze') return { text: 'Spí', tone: 'sleep', art: 'efekt-dym' };
        if (e.type === 'stealth') return { text: 'Skrytý', tone: 'shield', art: '' };
        if (e.type === 'stealth-off') return { text: 'Odhalený', tone: 'shield', art: '' };
        if (e.type === 'feign') return { text: 'Hraje mrtvého', tone: 'shield', art: 'efekt-stit' };
        if (e.type === 'rebirth') return { text: 'Znovu tady', tone: 'heal', art: 'efekt-jiskry' };
        if (e.type === 'again') return { text: 'Ještě jednou', tone: 'buff', art: '' };
        if (e.type === 'knowledge') return { text: 'Vědění', tone: 'buff', art: 'efekt-jiskry' };
        if (e.type === 'miss') return { text: 'Vedle', tone: 'shield', art: 'efekt-dym' };
        if (e.type === 'mana-bonus') return { text: 'Lucerna navíc', tone: 'buff', art: '' };
        if (e.type === 'fatigue') return { text: `Únava ${signed(-e.n)}`, tone: 'hit', art: 'efekt-zasah' };
        return null;
    };
    // Věta pro čtečku a krátkou hlášku uprostřed (jen události, které nejsou vidět na kartách). side 0 = hráč
    const sentenceFor = (e, foe) => {
        const who = e.side === 0 ? 'Ty' : foe;
        if (e.type === 'secret') return `${e.side === 0 ? 'Tvoje Lest' : `Lest: ${foe}`}: ${Karta.nameOf(e.id)}`;
        if (e.type === 'secret-set') return e.side === 0 ? 'Lest je nastražená' : ''; // soupeřovu už ohlásila ukázka rubu karty
        if (e.type === 'secret-open') return `Odhalená Lest: ${Karta.nameOf(e.id)}`;
        if (e.type === 'burn') return e.side === 0 ? `Plná ruka: ${Karta.nameOf(e.card.id)} odletí` : `${foe} má plnou ruku, karta odletí`;
        if (e.type === 'fatigue') return `${who === 'Ty' ? 'Prázdný balíček' : `${foe}: prázdný balíček`}, únava ${signed(-e.n)}`;
        if (e.type === 'mana-next') return e.side === 0 ? 'Příští tah máš lucernu navíc' : '';
        if (e.type === 'clover') return e.side === 0 ? 'Čtyřlístek: lucerna navíc' : `${foe}: Čtyřlístek`;
        return '';
    };
    // Rozpad při návratu domů: ptákům a sovám pírka, ostatním listí
    const PIECES = { sova: ['pirko-rezave', 'pirko-sede', 'pirko-bile'], ptak: ['pirko-bile', 'pirko-sede', 'pirko-zlate'], other: ['list-dub', 'list-javor', 'list-briza', 'list-buk'] };

    // ctx: { board, sound, reduced(), speed(), foeName(), cancelled() }
    const create = (ctx) => {
        const ms = (n) => Math.max(0, n * ctx.speed());
        const wait = (n) => new Promise(resolve => setTimeout(resolve, ms(n)));
        const sound = (name) => { try { if (ctx.sound && ctx.sound.play) ctx.sound.play(name); } catch (error) { /* zvuk není nutný */ } };
        const run = (el, frames, options) => {
            if (!el || !el.animate || ctx.reduced()) return Promise.resolve();
            const a = el.animate(frames, { easing: 'cubic-bezier(.2,.8,.3,1)', ...options, duration: ms(options.duration || 300), delay: ms(options.delay || 0) });
            return a.finished.catch(() => {});
        };
        const boxOf = (el) => {
            const fx = ctx.board.fx();
            if (!el || !fx) return null;
            const a = el.getBoundingClientRect();
            const b = fx.getBoundingClientRect();
            return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, w: a.width, h: a.height };
        };
        const addFx = (html, cls, box, size = 0) => {
            const fx = ctx.board.fx();
            if (!fx || !box) return null;
            const el = document.createElement('span');
            el.className = cls;
            el.innerHTML = html;
            el.style.setProperty('left', `${box.x.toFixed(1)}px`);
            el.style.setProperty('top', `${box.y.toFixed(1)}px`);
            if (size) el.style.setProperty('--size', `${Math.round(size)}px`);
            fx.appendChild(el);
            return el;
        };
        // Obrázek efektu a popisek nad prvkem; i = pořadí na témže prvku (další popisky jsou o kus výš)
        const pop = (target, label, i = 0) => {
            const box = boxOf(target);
            if (!box || !label) return;
            if (label.art && !ctx.reduced()) {
                const art = addFx(img(`${ART}/${label.art}.webp`), 'du-boom', box, Math.min(170, Math.max(box.w, 80) * 1.5));
                run(art, [{ transform: 'translate(-50%, -50%) scale(.45)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.35 }, { transform: 'translate(-50%, -50%) scale(1.12)', opacity: 0 }], { duration: 620 }).then(() => art && art.remove());
            }
            const at = { ...box, y: box.y - i * 24 };
            const text = addFx(esc(label.text), `du-float du-float-${label.tone}`, at);
            if (ctx.reduced()) { setTimeout(() => text && text.remove(), ms(900)); return; }
            run(text, [{ transform: 'translate(-50%, -30%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%, -60%) scale(1.15)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%, -90%) scale(1)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%, -150%) scale(1)', opacity: 0 }], { duration: 1050 }).then(() => text && text.remove());
        };
        const shake = (el) => run(el, [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 300, easing: 'linear' });
        const scatter = (el, id) => {
            const box = boxOf(el);
            if (!box || ctx.reduced()) return;
            const pool = PIECES[Karta.groupOf(id)] || PIECES.other;
            for (let i = 0; i < 6; i++) {
                const piece = addFx(img(`${ART}/${pool[i % pool.length]}.webp`), 'du-piece', box);
                const dx = (i - 2.5) * 20;
                run(piece, [{ transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% - ${38 + (i % 3) * 14}px)) rotate(${dx * 3}deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(calc(-50% + ${dx * 1.7}px), calc(-50% + 34px)) rotate(${dx * 7}deg)`, opacity: 0 }], { duration: 900 }).then(() => piece && piece.remove());
            }
        };

        // Ukázka karty uprostřed (soupeř zahrál kartu, spustila se Lest): velká karta, klepnutí ji zavře dřív
        const preview = async (card, title, time = 1500) => {
            const fx = ctx.board.fx();
            if (!fx || !card) return;
            const el = document.createElement('div');
            el.className = 'du-preview';
            el.innerHTML = `<p>${esc(title)}</p>${card.id ? `${Karta.face(card)}<p class="du-preview-text">${esc(Karta.lineOf(card))}</p>` : Karta.back()}`;
            fx.appendChild(el);
            if (ctx.renderIcons) ctx.renderIcons(el);
            run(el, [{ transform: 'translate(-50%, -46%) scale(.8)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }], { duration: 220 });
            await Promise.race([wait(time), new Promise(resolve => el.addEventListener('click', resolve, { once: true }))]);
            await run(el, [{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(.85)', opacity: 0 }], { duration: 160 });
            el.remove();
        };

        const elOf = (e) => (e.hero ? ctx.board.el('hrdina', e.side) : e.u ? ctx.board.el('tvor', e.u) : null);
        const lunge = async (from, to) => {
            const a = boxOf(from);
            const b = boxOf(to);
            if (!a || !b || ctx.reduced()) return;
            const dx = (b.x - a.x) * 0.72;
            const dy = (b.y - a.y) * 0.72;
            from.classList.add('du-front');
            await run(from, [{ transform: 'translate(0, 0) scale(1)' }, { transform: `translate(${(-dx * 0.1).toFixed(0)}px, ${(-dy * 0.1).toFixed(0)}px) scale(1.06)`, offset: 0.35 }, { transform: `translate(${dx.toFixed(0)}px, ${dy.toFixed(0)}px) scale(1.04)` }], { duration: 330, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' });
        };
        const settle = (from) => { if (!from) return; from.classList.remove('du-front'); from.getAnimations().forEach(a => { const now = getComputedStyle(from).transform; a.cancel(); run(from, [{ transform: now === 'none' ? 'none' : now }, { transform: 'none' }], { duration: 230 }); }); };

        // Celá akce: events z enginu, paint(ghosts) překreslí plochu na nový stav a nechá duchy (čísla poražených tvorů)
        const play = async (events, { paint, isMine }) => {
            const foe = ctx.foeName();
            const dead = events.filter(e => e.type === 'death' || e.type === 'return');
            const ghosts = new Set(dead.map(e => e.u));
            const attack = events.find(e => e.type === 'attack');
            const played = events.find(e => e.type === 'play');
            // 1. Co zahrál soupeř: ukázka karty (Lest jen rubem)
            if (played && !isMine) {
                await preview(played.kind === 'lest' ? {} : { id: played.id }, played.kind === 'lest' ? `${foe} nastraží Lest` : `${foe} hraje`, played.kind === 'lest' ? 900 : 1500);
                if (ctx.cancelled()) return;
            }
            // 2. Výpad útočníka k cíli
            const attacker = attack ? ctx.board.el('tvor', attack.u) : null;
            if (attack) {
                await lunge(attacker, attack.target === 'hero' ? ctx.board.el('hrdina', 1 - attack.side) : ctx.board.el('tvor', attack.target));
                sound('snap');
            }
            // 3. Lsti, které se při tom spustily
            for (const e of events.filter(x => x.type === 'secret')) {
                if (ctx.cancelled()) return;
                await preview({ id: e.id }, sentenceFor(e, foe), 1500);
            }
            if (ctx.cancelled()) return;
            // 4. Nový stav, poražení zůstávají jako duchové
            paint(ghosts);
            settle(attacker);
            const root = ctx.board.root();
            if (!root) return;
            root.querySelectorAll('[data-new]').forEach((el, i) => {
                delete el.dataset.new;
                if (el.classList.contains('du-c')) run(el, [{ transform: 'translateY(-26px) scale(1.25)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: 320 });
                else run(el, [{ opacity: 0, translate: '60px -50px' }, { opacity: 1, translate: '0 0' }], { duration: 300, delay: Math.min(i, 5) * 70, fill: 'backwards' });
            });
            // 5. Zásahy, posily a další účinky nad prvky, každý další popisek téhož prvku o kus výš a později
            const count = new Map();
            let last = 0;
            let hits = 0;
            for (const e of events) {
                const label = labelFor(e);
                const target = label ? (e.type === 'fatigue' ? ctx.board.el('hrdina', e.side) : elOf(e)) : null;
                if (label && target) {
                    const key = e.hero || e.type === 'fatigue' ? `h${e.side}` : e.u;
                    const n = count.get(key) || 0;
                    count.set(key, n + 1);
                    const at = n * 260;
                    last = Math.max(last, at);
                    setTimeout(() => { if (!ctx.cancelled()) pop(target, label); }, ms(at));
                    if (e.type === 'hit' && e.n) { hits += 1; shake(target); }
                }
                if (e.type === 'env') { const box = boxOf(ctx.board.el('prostredi')); pop(ctx.board.el('prostredi'), { text: Karta.nameOf(e.id), tone: 'buff', art: box ? 'efekt-vlna' : '' }); }
                const text = sentenceFor(e, foe);
                if (text && e.type !== 'secret') { ctx.say(text); last = Math.max(last, 700); }
            }
            if (hits && !attack) sound('snap');
            if (events.some(e => e.type === 'heal')) sound('nestPet');
            const effects = count.size > 0;
            // 6. Poražení se vracejí domů
            if (ghosts.size) {
                await wait(attack ? 380 : 480);
                if (ctx.cancelled()) return;
                await Promise.all(dead.map(async e => {
                    const el = ctx.board.el('tvor', e.u);
                    if (!el) return;
                    if (e.type === 'death') scatter(el, e.id);
                    await run(el, [{ transform: 'scale(1)', opacity: 1 }, { transform: e.type === 'return' ? `translateY(${e.side === 0 ? 80 : -80}px) scale(.7)` : 'scale(.7) rotate(5deg)', opacity: 0 }], { duration: 340, fill: 'forwards' });
                }));
                if (ctx.cancelled()) return;
                paint(new Set());
            }
            await wait(effects ? last + 420 : last || (played || attack ? 160 : 60));
        };
        return { play, preview, pop, wait, sound, shake };
    };

    return { labelFor, sentenceFor, create };
});
