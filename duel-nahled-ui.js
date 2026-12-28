// Karetní duel: náhled výsledku útoku (docs/sovicka/85-karetni-duel.md, oddíl 85.40). Hráč vidí ještě před útokem, jak dopadne jeho tvor
// i cíl. Nic se tu nepočítá znovu: útok se zkusí skutečným enginem na kopii hry, takže náhled nemůže tvrdit nic jiného, než co se stane.
// - attack(stav, tvor, cíl) → { mine, foe | hero, lest … } nebo null. Počítá jen s tím, co hráč smí vědět (Duel.view): zakryté Lsti soupeře
//   vynechá a jen řekne, že tam nějaká je (lest). Odhalenou Lest hráč zná, proto se s ní počítá. opens = útokem na hrdinu se tvor odkryje,
//   loss = [moje, soupeřova] výdrž, kterou hrdinové ztratí za poražené tvory, end = 'win' | 'loss' | 'draw' | '' (85.44).
// - chip(výsledek) = štítek na kartě cíle (nahoře cíl, dole hráčův tvor), panel(výsledek) = věty uprostřed, když šipka míří na cíl,
//   say(výsledek) = totéž slovy pro čtečku.
// - warn(stav, karta) = věta u karty z ruky, když by teď její účinek přišel nazmar nebo by hrdina ztratil výdrž za prázdný balíček.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-symboly.js') : root.MudrlantDuelSymboly
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelNahled = api;
})(typeof self !== 'undefined' ? self : this, (Duel, Texty, Karta, Symboly) => {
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
        const out = { target, lest, mine: fateOf(mine, ME, result), miss: has('miss'), moved: has('redirect'), end: Duel.resultFor(result.state, ME) };
        out.win = out.end === 'win';
        out.loss = [ME, FOE].map(s => result.events.filter(e => e.type === 'hit' && e.hero && e.why === 'ztrata' && e.side === s).reduce((n, e) => n + e.n, 0));
        // Kdo si po výhře bere kartu z prázdného balíčku, stojí to jeho hrdinu výdrž
        out.empty = result.events.filter(e => e.type === 'fatigue' && e.side === ME).reduce((n, e) => n + e.n, 0);
        const after = result.state.p[ME].board.find(c => c.u === u);
        out.opens = Boolean(after && after.op && !mine.op);
        if (other) out.foe = fateOf(other, FOE, result);
        else out.hero = { from: Math.max(0, foe.hp), to: Math.max(0, result.state.p[FOE].hp) };
        return out;
    };

    // --- Karta, která by teď přišla nazmar (85.46) ---
    // Věta do panelu u karty z ruky, '' = nic zvláštního. Zase jen zkouška na kopii hry: zakryté Lsti soupeře v ní zůstanou zakryté
    const IDLE = ['play', 'summon', 'knowledge'];
    const warn = (state, card) => {
        const kind = Duel.rules.kindOf(card.id);
        if (kind === 'prostredi') return state.env && state.env.id === card.id ? 'Stejné Prostředí už platí.' : '';
        const { events, error } = Duel.apply(Duel.view(state, ME), { type: 'play', u: card.u });
        if (error) return '';
        const lost = events.filter(e => e.type === 'fatigue' && e.side === ME).reduce((n, e) => n + e.n, 0);
        if (lost) return `V balíčku nemáš dost karet, tvůj hrdina ztratí ${Texty.vydrze(lost)}.`;
        // Naučená schopnost (oddíl 136), která by po správné odpovědi neudělala to hlavní: Lov nemá cíl (na poli soupeře není žádný tvor,
        // nebo jen skrytí), Pomoc, Uspávání a Léčení by přidaly jen výdrž tvorovi samotnému
        if (kind === 'tvor' && state.p[ME].correct && Duel.skillOf(card) && !Duel.swapOf(card)) {
            const done = events.find(e => e.why === `umi-${card.sk}`);
            if (!done) return `${Texty.skillDone(card.sk, card.id, false).name} teď nemá na koho zapůsobit.`;
            if (done.type === 'buff' && done.u === done.by) { const x = Texty.skillDone(card.sk, card.id, false, true); return `${x.name}: ${x.text}.`; }
        }
        if (events.some(e => !IDLE.includes(e.type)) || events.filter(e => e.type === 'summon').length > 1) return '';
        if (kind === 'pomucka') return 'Karta by teď nic nezměnila.';
        return kind === 'tvor' && Duel.rules.abOf({ id: card.id }).play ? 'Účinek po zahrání teď nemá na koho zapůsobit.' : '';
    };

    // --- Slova ---
    const LEST = 'Nastražená Lest soupeře může výsledek změnit.';
    // Co se stane s hrdinou, když tvor padne. how = { loss, end, foe }: komu tvor patří a jestli tím hra skončí
    const lossText = ({ loss = 0, end = '', foe = false } = {}) => (end === 'draw' ? ' a hra skončí remízou' : end && (end === 'win') === foe ? ` a ${foe ? 'vyhraješ' : 'prohraješ'}`
        : loss ? `, ${foe ? 'jeho' : 'tvůj'} hrdina ztratí ${Texty.vydrze(loss)}` : '');
    const fateText = (f, how) => {
        const g = (text) => Texty.say(text, f.id);
        const stop = f.stop ? ' V příštím tahu neútočí.' : '';
        if (f.back) return 'Vrátí se na pole s plnou výdrží.';
        if (f.dead) return f.egg ? 'Rozbije se.' : `${f.jed ? g('Jed {ho} hned porazí') : f.bird ? g('Beruška {ho} hned porazí') : 'Zmizí z pole'}${lossText(how)}.`;
        if (f.stays) return `Zůstane na poli s ${f.to === 1 ? '1 výdrží' : `výdrží ${f.to}`}.`;
        if (!f.lost) return `Neztratí nic.${stop}`;
        return `Ztratí ${Texty.vydrze(f.lost)}${f.got ? ` a ${f.got} získá zpět` : ''}.${stop}`;
    };
    const heroText = (r) => (r.win ? 'Vyhraješ.' : r.moved ? 'Útok místo něj zasáhne tvora.' : r.hero.from === r.hero.to ? 'Neztratí nic.' : `Ztratí ${Texty.vydrze(r.hero.from - r.hero.to)}.`);
    const foeText = (r) => (r.hero ? heroText(r) : r.miss ? 'Útok ho mine.' : fateText(r.foe, { loss: r.loss[FOE], end: r.end, foe: true }));
    const mineText = (r) => fateText(r.mine, { loss: r.loss[ME], end: r.end });
    // Věty navíc: odkrytí po útoku na hrdinu a únava, když si vítěz bere kartu z prázdného balíčku
    const notes = (r) => [
        r.opens && !r.win ? `${Karta.nameOf(r.mine.id)} se odkryje. Do tvého příštího tahu se nebrání.` : '',
        r.empty && !r.win ? `V balíčku nemáš další kartu, tvůj hrdina ztratí ${Texty.vydrze(r.empty)}${r.end === 'loss' ? ' a prohraješ' : ''}.` : ''
    ].filter(Boolean);
    const nameOf = (r) => (r.hero ? 'Hrdina soupeře' : Karta.nameOf(r.foe.id));
    const say = (r) => `Když ${Karta.nameOf(r.mine.id)} zaútočí: ${nameOf(r)}: ${foeText(r)} ${Karta.nameOf(r.mine.id)}: ${mineText(r)}${[...notes(r), r.lest ? LEST : ''].filter(Boolean).map(x => ` ${x}`).join('')}`;

    // --- Obrázky ---
    const heart = () => img(`${ART}/stat-vydrz.webp`);
    // Nula je výrazná: na první pohled je vidět, že karta skončí (přání uživatele 23. 12. 2026 místo slova poražený)
    const change = (from, to) => `<span class="du-nah-h">${heart()}<b>${from}</b><i></i><b${to ? '' : ' class="du-nah-nula"'}>${to}</b></span>`;
    const face = (f) => `<span class="du-tok${f.egg ? ' du-tok-karta' : ''}">${img(f.egg ? Karta.illustrationOf(f.id) : Karta.creatureArt({ ...f.card, id: f.id }))}</span>`;
    const drop = (f) => (f.dead && (f.jed || f.bird) ? img(`${ART}/stav-jed.webp`, 'du-nah-jed') : '');
    // Krátký výsledek na štítek: výdrž před a po, slovem jen Fénix, který se s plnou výdrží vrátí
    const short = (f) => (f.back ? '<b class="du-nah-slovo">Vrátí se</b>' : `${change(f.from, f.to)}${drop(f)}`);
    // Štítek na kartě cíle. U hrdiny bez spodního řádku, když se hráčovu tvorovi nic nestane
    const chip = (r) => {
        const top = r.win ? '<b class="du-nah-slovo">Vyhraješ</b>' : r.hero ? change(r.hero.from, r.hero.to) : short(r.foe);
        const safe = r.hero && !r.mine.dead && r.mine.from === r.mine.to && (!r.opens || r.win);
        const own = r.end === 'loss' ? '<b class="du-nah-slovo">Prohraješ</b>' : r.end === 'draw' ? '<b class="du-nah-slovo">Remíza</b>' : r.opens && r.mine.from === r.mine.to ? `${Symboly.one('!stit', 'du-nah-stit')}<b class="du-nah-slovo">Odkryje se</b>` : short(r.mine);
        return `<span class="du-nah" aria-hidden="true"><span class="du-nah-cil${r.win || (r.foe && r.foe.dead) ? ' du-nah-padne' : ''}">${top}</span>${safe ? '' : `<span class="du-nah-ja${r.mine.dead ? ' du-nah-padnu' : ''}">${face(r.mine)}${own}</span>`}</span>`;
    };
    // Pruh uprostřed: vlevo hráčův tvor, vpravo cíl. heroFace = portrét hrdiny soupeře (duel-ui.js)
    const panel = (r, heroFace = '') => {
        const side = (art, name, from, to, text, bad) => `<div class="du-nahled-kdo${bad ? ' du-nahled-padne' : ''}">${art}<p><b>${esc(name)}</b>${change(from, to)}<small>${esc(text)}</small></p></div>`;
        const m = r.mine;
        const right = r.hero ? side(`<span class="du-tok du-tok-hero">${heroFace}</span>`, 'Hrdina soupeře', r.hero.from, r.hero.to, heroText(r), false) : side(face(r.foe), Karta.nameOf(r.foe.id), r.foe.from, r.foe.to, foeText(r), false);
        return `<div class="du-nahled"><div class="du-nahled-oba">${side(face(m), Karta.nameOf(m.id), m.from, m.to, mineText(r), m.dead)}<i class="du-tok-to du-tok-utok"></i>${right}</div>${notes(r).map(text => `<p class="du-nahled-lest du-nahled-odkryje">${esc(text)}</p>`).join('')}${r.lest ? `<p class="du-nahled-lest">${LEST}</p>` : ''}</div>`;
    };

    return { LEST, attack, warn, fateText, say, chip, panel };
});
