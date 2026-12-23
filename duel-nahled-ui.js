// Karetní duel: náhled výsledku útoku (docs/sovicka/85-karetni-duel.md, oddíl 85.40). Hráč vidí ještě před útokem, jak dopadne jeho tvor
// i cíl. Nic se tu nepočítá znovu: útok se zkusí skutečným enginem na kopii hry, takže náhled nemůže tvrdit nic jiného, než co se stane.
// - attack(stav, tvor, cíl) → { mine, foe | hero, lest … } nebo null. Počítá jen s tím, co hráč smí vědět (Duel.view): zakryté Lsti soupeře
//   vynechá a jen řekne, že tam nějaká je (lest). Odhalenou Lest hráč zná, proto se s ní počítá.
// - chip(výsledek) = štítek na kartě cíle (nahoře cíl, dole hráčův tvor), panel(výsledek) = věty uprostřed, když šipka míří na cíl,
//   say(výsledek) = totéž slovy pro čtečku.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelNahled = api;
})(typeof self !== 'undefined' ? self : this, (Duel, Texty, Karta) => {
    'use strict';
    const ME = 0;
    const FOE = 1;
    const { ART, esc, img } = Karta;

    // --- Výpočet ---
    // Jak dopadl jeden tvor: z kolika výdrže na kolik, jestli padne a proč
    const fateOf = (before, side, result) => {
        const after = result.state.p[side].board.find(c => c.u === before.u);
        const events = result.events.filter(e => e.side === side && e.u === before.u);
        const hits = events.filter(e => e.type === 'hit');
        const sum = (list) => list.reduce((n, e) => n + (e.n || 0), 0);
        return {
            u: before.u, id: before.id, card: before.card || { id: before.id }, egg: Duel.rules.isEgg(before),
            from: before.h, to: after ? Math.max(0, after.h) : 0, dead: !after, lost: sum(hits), got: sum(events.filter(e => e.type === 'heal')),
            back: events.some(e => e.type === 'rebirth'), stays: events.some(e => e.type === 'feign'),
            jed: hits.some(e => e.left && !e.ptaci), bird: hits.some(e => (e.left && e.ptaci) || e.why === 'jedptaci'),
            stop: Boolean(after) && events.some(e => e.type === 'freeze')
        };
    };
    const attack = (state, u, target) => {
        const st = Duel.view(state, ME);
        const foe = st.p[FOE];
        const lest = foe.secrets.some(x => !x.open);
        foe.secrets = foe.secrets.filter(x => x.open);
        const mine = st.p[ME].board.find(c => c.u === u);
        const other = target === 'hero' ? null : foe.board.find(c => c.u === target);
        if (!mine || (target !== 'hero' && !other)) return null;
        const result = Duel.apply(st, { type: 'attack', u, target });
        if (result.error) return null;
        const has = (type) => result.events.some(e => e.type === type);
        const out = { target, lest, mine: fateOf(mine, ME, result), miss: has('miss'), moved: has('redirect'), win: Boolean(result.state.win && result.state.win.side === ME) };
        if (other) out.foe = fateOf(other, FOE, result);
        else out.hero = { from: Math.max(0, foe.hp), to: Math.max(0, result.state.p[FOE].hp) };
        return out;
    };

    // --- Slova ---
    const LEST = 'Nastražená Lest soupeře může výsledek změnit.';
    const fateText = (f) => {
        const g = (text) => Texty.say(text, f.id);
        const stop = f.stop ? ' V příštím tahu neútočí.' : '';
        if (f.back) return 'Vrátí se na pole s plnou výdrží.';
        if (f.dead) return f.egg ? 'Rozbije se.' : f.jed ? g('Jed {ho} hned porazí.') : f.bird ? g('Beruška {ho} hned porazí.') : g('Bude {porazeny}.');
        if (f.stays) return `Zůstane na poli s ${f.to === 1 ? '1 výdrží' : `výdrží ${f.to}`}.`;
        if (!f.lost) return `Neztratí nic.${stop}`;
        return `Ztratí ${Texty.vydrze(f.lost)}${f.got ? ` a ${f.got} získá zpět` : ''}.${stop}`;
    };
    const heroText = (r) => (r.win ? 'Vyhraješ.' : r.moved ? 'Útok místo něj zasáhne tvora.' : r.hero.from === r.hero.to ? 'Neztratí nic.' : `Ztratí ${Texty.vydrze(r.hero.from - r.hero.to)}.`);
    const foeText = (r) => (r.hero ? heroText(r) : r.miss ? 'Útok ho mine.' : fateText(r.foe));
    const nameOf = (r) => (r.hero ? 'Hrdina soupeře' : Karta.nameOf(r.foe.id));
    const say = (r) => `Když ${Karta.nameOf(r.mine.id)} zaútočí: ${nameOf(r)}: ${foeText(r)} ${Karta.nameOf(r.mine.id)}: ${fateText(r.mine)}${r.lest ? ` ${LEST}` : ''}`;

    // --- Obrázky ---
    const heart = () => img(`${ART}/stat-vydrz.webp`);
    const change = (from, to) => `<span class="du-nah-h${to < from ? ' du-nah-min' : ''}">${heart()}<b>${from}</b><i></i><b>${to}</b></span>`;
    const face = (f) => `<span class="du-tok${f.egg ? ' du-tok-karta' : ''}">${img(f.egg ? Karta.illustrationOf(f.id) : Karta.creatureArt({ ...f.card, id: f.id }))}</span>`;
    const drop = (f) => (f.dead && (f.jed || f.bird) ? img(`${ART}/stav-jed.webp`, 'du-nah-jed') : '');
    // Krátký výsledek na štítek: slovo, když tvor padne, jinak výdrž před a po
    const short = (f, cap) => {
        const word = f.back ? 'vrátí se' : f.dead ? (f.egg ? 'rozbité' : Texty.say('{porazeny}', f.id)) : '';
        return word ? `<b class="du-nah-slovo">${cap ? Karta.cap(word) : word}</b>${drop(f)}` : change(f.from, f.to);
    };
    // Štítek na kartě cíle. U hrdiny bez spodního řádku, když se hráčovu tvorovi nic nestane
    const chip = (r) => {
        const top = r.hero ? (r.win ? '<b class="du-nah-slovo">Vyhraješ</b>' : change(r.hero.from, r.hero.to)) : short(r.foe, true);
        const safe = r.hero && !r.mine.dead && r.mine.from === r.mine.to;
        return `<span class="du-nah" aria-hidden="true"><span class="du-nah-cil${r.win || (r.foe && r.foe.dead) ? ' du-nah-padne' : ''}">${top}</span>${safe ? '' : `<span class="du-nah-ja${r.mine.dead ? ' du-nah-padnu' : ''}">${face(r.mine)}${short(r.mine, false)}</span>`}</span>`;
    };
    // Pruh uprostřed: vlevo hráčův tvor, vpravo cíl. heroFace = portrét hrdiny soupeře (duel-ui.js)
    const panel = (r, heroFace = '') => {
        const side = (art, name, from, to, text, bad) => `<div class="du-nahled-kdo${bad ? ' du-nahled-padne' : ''}">${art}<p><b>${esc(name)}</b>${change(from, to)}<small>${esc(text)}</small></p></div>`;
        const m = r.mine;
        const right = r.hero ? side(`<span class="du-tok du-tok-hero">${heroFace}</span>`, 'Hrdina soupeře', r.hero.from, r.hero.to, heroText(r), false) : side(face(r.foe), Karta.nameOf(r.foe.id), r.foe.from, r.foe.to, foeText(r), false);
        return `<div class="du-nahled"><div class="du-nahled-oba">${side(face(m), Karta.nameOf(m.id), m.from, m.to, fateText(m), m.dead)}<i class="du-tok-to du-tok-utok"></i>${right}</div>${r.lest ? `<p class="du-nahled-lest">${LEST}</p>` : ''}</div>`;
    };

    return { LEST, attack, fateText, say, chip, panel };
});
