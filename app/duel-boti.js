// Karetní duel: boti (docs/sovicka/85-karetni-duel.md, oddíly 85.7, 85.19 a 85.23). Šest lesních soupeřů a tři roboti z Dobývání.
// - Bot rozhoduje jen podle toho, co vidí i člověk: dostává view(state, side) z duel.js (nevidí ruku, balíček ani Lsti soupeře,
//   test hlídá, že na view i na celém stavu zvolí totéž). Náhoda je ze semínka bota (side.bs) a čísla tahu, takže stejná partie
//   dá stejné tahy a bot nic neukládá.
// - Obtížnost (BOTS[…].level) určuje chytrost tahů, přesnost odpovědí BOTS[…].acc, povaha (style) výběr tvorů, dalších karet,
//   oblíbená témata a chuť útočit na hrdinu. Balíček bota má stejnou sílu sbírky jako hráč (skrytá úroveň, 85.19).
// - Vejce (85.34): bot ho položí, když mu na poli zbývá místo a nemá za co zahrát lepšího tvora. Soupeřovo rozbíjí podle průměrné
//   hodnoty tvora, který by se z něj vylíhl (víc nevidí), a jen když na to jeho tvorové stačí.
// - Závod o výdrž (85.43): střední a těžký bot odhaduje, kdo koho dřív porazí. Když vyhrává, tlačí na hrdinu, když prohrává, vyřazuje
//   tvory s velkým útokem a pošle Hlídku dřív. Lehký bot to neumí, útočit pořád jen na hrdinu se proto vyplatí jen proti němu.
// - Odkrytí (85.44): střední a těžký bot ví, že na odkrytého tvora smí hned i čerstvým tvorem, že se odkrytý nebrání a že hrdina
//   poraženého tvora ztratí výdrž (rule). Lehký bot to neví: čerstvým tvorem neútočí a odkrytého se bojí jako každého jiného.
// - Hladový bot bez závodu, se kterým se ladila čísla katalogu (85.25), zůstal jen pro simulaci rovnováhy (id SIM_BOT, ve hře není).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel-balicek.js') : root.MudrlantDuelBalicek,
        isNode ? require('./duel-losovani.js') : root.MudrlantDuelLosovani
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelBoti = api;
})(typeof self !== 'undefined' ? self : this, (Duel, K, Balicek, Losovani) => {
    'use strict';
    const R = K.RULES;
    const { rndKey, rules } = Duel;
    const { def, kindOf, isEgg, has, atkOf, lovOf, attackTargets, heroAttackable, guardsOf, playTargets, playTargetKind, abOf, costOf, visible, onlyOpen, isOpen, countsLoss, strongest } = rules;

    // Chytrost podle obtížnosti: lethal = počítá smrtelný útok na hrdinu, finish = vidí i výhru přes poražené tvory a Hlídku (85.46),
    // smart = lepší míření Pomůcek, Prostředí a Lstí, race = počítá závod o výdrž (85.43), rule = zná odkrytí (85.44). Chyby (měření
    // v 85.37, 85.43, 85.44 a 85.46): hold = jak často po první kartě v tahu další nezahraje, miss = jak často místo nejlepšího útoku
    // zvolí druhý nejlepší. I ten se musí vyplatit, svého tvora bot zbytečně neztratí
    const LEVELS = {
        easy: { hold: 0.4, miss: 0.5, lethal: false, smart: false, race: false, rule: false },
        medium: { hold: 0.4, miss: 0, lethal: true, finish: true, smart: false, race: true, rule: true },
        hard: { hold: 0.53, miss: 0.2, lethal: true, finish: true, smart: true, race: true, rule: true },
        sim: { hold: 0, miss: 0, lethal: true, smart: false, race: false, rule: true }
    };
    // Hladový bot pro simulaci rovnováhy (85.25): Mudrlant bez závodu a bez chyb. Není v katalogu soupeřů, takže ho ve hře nejde vybrat
    const SIM_BOT = 'simulace';
    const botOf = (id) => (id === SIM_BOT ? { ...K.BOTS.mudrlant, level: 'sim' } : K.BOTS[id] || K.BOTS.mudrlant);
    // Povaha: oblíbené vlastnosti a schopnosti tvorů (váha při výběru druhů), naučené schopnosti sk, které jeho tvorové umějí častěji
    // (oddíl 136), skladba dalších karet a chuť útočit na hrdinu
    const STYLES = {
        pomucky: { kw: [], ab: ['end.healOther', 'play.healTeam', 'end.healHero', 'vedeni.draw', 'onKill.draw'], sk: ['p', 'c'], others: { pomucka: 3 }, face: 0 },
        rychlost: { kw: ['rychly', 'vypad', 'prelet'], ab: ['play.teamAtk', 'end.pingHero', 'onKill.again'], sk: ['r'], others: { pomucka: 1 }, face: 0.3 },
        lsti: { kw: ['skryty', 'restealth', 'restealthOnce', 'jed', 'feign'], ab: [], sk: ['s'], others: { lest: 3 }, face: 0 },
        hlidka: { kw: ['hlidka', 'pancir', 'svine'], ab: ['end.grow', 'aura', 'end.healFull'], sk: ['p', 's', 'b'], others: { prostredi: 1 }, face: -0.3 },
        bystrost: { kw: ['first'], ab: ['play.reveal', 'play.dmg', 'onKill.heal', 'onKill.draw', 'play.bounce'], sk: ['l'], others: { pomucka: 1 }, face: 0 },
        bajni: { g: 'baj', kw: [], ab: [], sk: ['l', 's'], others: { prostredi: 2 }, face: 0 }
    };

    // --- Odhad hodnoty tvora (stejný jako v simulaci, ze které jsou čísla katalogu) ---
    const value = (c) => (isEgg(c) ? EGG_VALUE[c.id] : c.a + c.h + (c.kw.length ? 1 : 0) + (Object.keys(abOf(c)).length ? 1 : 0));
    // Vejce má průměrnou hodnotu tvorů, kteří se z něj můžou vylíhnout. Kdo si ho cení míň, rozbíjí ho málo a prohrává o 1 až 2 % víc (85.34)
    const EGG_VALUE = Object.fromEntries(K.EGG_IDS.map(egg => {
        const pool = K.eggPool(egg);
        return [egg, pool.reduce((s, id) => s + value({ id, ...K.SPECIES[id] }), 0) / pool.length];
    }));
    const botRand = (view, side, key) => rndKey(view.p[side].bs || `bot${side}`, `${view.turn}|${view.ac}|${key}`);

    // --- Výběr okruhu, odpověď, výměna karet ---
    const pickTopic = (view, side, botId) => {
        const bot = botOf(botId);
        const opts = view.q.opts;
        const fav = opts.findIndex(o => (bot.topics || []).includes(o.t));
        if (fav >= 0) return fav;
        const own = opts.findIndex(o => o.src === 'partak');
        if (own >= 0) return own;
        return Math.floor(botRand(view, side, 'okruh') * opts.length);
    };
    // Správnost odpovědi bota: semínko bota a číslo jeho tahu, přesnost podle obtížnosti (bot na skutečnou otázku neodpovídá, 85.6)
    const answerOf = (view, side, acc) => rndKey(view.p[side].bs || `bot${side}`, `odpoved|${view.n[side]}`) < acc;
    // Výměna karet: vrátí drahé karty (4 a víc luceren), jako v simulaci
    const mulliganOf = (view, side) => view.p[side].hand.filter(card => costOf(card) >= 4).map(card => card.u);

    // --- Hraní karet ---
    // Kolik výdrže opravdu ztratí tvor soupeře (sh = štít Ochrany, chrání jen v cizím tahu)
    const hpAfterArmor = (t, n) => n - (has(t, 'pancir') ? 1 : 0) - (has(t, 'svine') ? 2 : 0) - (t.sh || 0);
    const killable = (t, n) => !has(t, 'ocas') && !has(t, 'feign') && t.h <= hpAfterArmor(t, n);
    const bestEnemy = (targets, n, dmgVs) => {
        if (!targets.length) return null;
        const kills = targets.filter(t => killable(t, n + (dmgVs && t.g === dmgVs ? 1 : 0)));
        const pool = kills.length ? kills : targets;
        return [...pool].sort((x, y) => value(y) - value(x) || x.u - y.u)[0];
    };
    // Cíl pro kartu s cílem (schopnost tvora nebo Pomůcka): stejná pravidla jako v simulaci
    const targetFor = (view, side, card, params) => {
        const targets = playTargets(view, side, card);
        if (!targets.length) return undefined;
        const d = def(card.id);
        const kind = playTargetKind(card);
        if (K.SPECIES[card.id] || K.TOKENS[card.id]) {
            const p = d.ab.play || {};
            if (p.dmg) return bestEnemy(targets, p.dmg, p.dmgVs).u;
            if (p.bounce) return [...targets].sort((x, y) => value(y) - value(x) || x.u - y.u)[0].u;
            if (p.entangle) return [...targets].sort((x, y) => atkOf(view, y) - atkOf(view, x) || x.u - y.u)[0].u;
            if (p.buffOther) return [...targets].sort((x, y) => value(y) - value(x) || x.u - y.u)[0].u;
        }
        const e = d.eff || {};
        if (kind === 'enemy') {
            if (e.dmg) return bestEnemy(targets, e.dmg).u;
            return [...targets].sort((x, y) => atkOf(view, y) - atkOf(view, x) || value(y) - value(x) || x.u - y.u)[0].u;
        }
        // Posila: tvor, který může útočit, s nejvyšší hodnotou
        const ready = targets.filter(c => !c.fr || has(c, 'rychly') || c.rt);
        const pool = (e.rush ? targets.filter(c => c.fr && !has(c, 'rychly')) : ready).length ? (e.rush ? targets.filter(c => c.fr && !has(c, 'rychly')) : ready) : targets;
        return [...pool].sort((x, y) => value(y) - value(x) || x.u - y.u)[0].u;
    };
    // Prostředí: součet útoku a výdrže, který přidá tvým tvorům, mínus to, co přidá soupeřovým
    const envGain = (view, side, id) => {
        const e = K.OTHERS[id].env;
        const score = (c) => {
            if (isEgg(c)) return 0;
            let s = 0;
            if (e.atkIds && e.atkIds.includes(c.id)) s += e.atk;
            else if (e.atkKw && (def(c.id).kw || []).includes(e.atkKw)) s += e.atk;
            else if (e.atkG && c.g === e.atkG) s += e.atk;
            else if (e.atkAll && !(e.except || []).includes(c.id)) s += e.atkAll;
            if (e.hpG && c.g === e.hpG) s += e.hp;
            if (e.guardShield && has(c, 'hlidka')) s += 1;
            if (e.hpAll) s += e.hpAll;
            if (e.endHeal && c.h < c.m) s += e.endHeal;
            if (e.endDmgAll) s -= c.h <= e.endDmgAll ? value(c) : 1;
            return s;
        };
        const mine = view.p[side].board.reduce((s, c) => s + score(c), 0);
        const theirs = view.p[1 - side].board.reduce((s, c) => s + score(c), 0);
        // První svítání nemění čísla na poli, vyplatí se s málo kartami v ruce
        return mine - theirs + (e.drawCorrect && view.p[side].hand.length <= 4 ? 1 : 0);
    };
    // --- Závod o výdrž (85.43): za kolik tahů kdo koho porazí, když všichni útočí jen na hrdinu ---
    // Počítá se jen z toho, co je na stole: výdrž hrdinů a Hlídek a útok tvorů, kteří příště můžou na hrdinu (ne uspaní). lead je náskok
    // bota v tazích (záporný = prohrává), nejvýš LEAD_MAX na obě strany, aby prázdné pole nedalo nekonečno
    const LEAD_MAX = 3;
    const raceOf = (view, side) => {
        const hits = (s) => view.p[s].board.filter(c => !isEgg(c) && !has(c, 'noface') && !c.frz && !c.na)
            .reduce((n, c) => n + atkOf(view, c) * (has(c, 'dvojity') ? 2 : 1), 0);
        const wall = (s) => view.p[s].hp + guardsOf(view, s).reduce((n, c) => n + c.h, 0);
        const his = hits(1 - side);
        const lead = wall(side) / Math.max(0.5, his) - wall(1 - side) / Math.max(0.5, hits(side));
        return { his, lead: Math.max(-LEAD_MAX, Math.min(LEAD_MAX, lead)) };
    };
    // Bot závod prohrává (soupeř má na poli útok a porazí ho dřív)
    const losing = (view, side, params) => {
        if (!params.race) return false;
        const race = raceOf(view, side);
        return race.his > 0 && race.lead < -0.5;
    };

    // Naučená schopnost z Hnízda (oddíl 136): co přinese, když bot tvora zahraje teď, ve stejných jednotkách jako value. Platí jen po
    // správné odpovědi, po špatné je lepší nechat si takového tvora na příště (a ze dvou stejně drahých zahrát ten druhý)
    const skillGain = (view, side, card) => {
        const skill = Duel.swapOf(card) ? null : Duel.skillOf(card);
        if (!skill) return 0;
        if (!view.p[side].correct) return -1;
        const foe = 1 - side;
        if (skill.rush) return Duel.creatureStats(card).a * 0.7;
        if (skill.hit) { const t = strongest(view, foe); return !t ? 0 : killable(t, skill.hit) ? value(t) : Math.max(0, Math.min(1, hpAfterArmor(t, skill.hit))); }
        if (skill.freeze) { const t = strongest(view, foe, true); return t ? atkOf(view, t) * 0.7 : skill.alone; }
        if (skill.shield) return 2;
        if (skill.heal) { const lost = view.p[side].max0 - view.p[side].hp; return lost > 0 ? Math.min(skill.heal, lost) * 0.5 : skill.alone; }
        return (view.p[side].board.filter(c => !isEgg(c)).length || skill.alone) * skill.team;
    };
    // Kterou kartu zahrát teď (nebo null). Pořadí jako v simulaci: Pomůcka, která porazí cenného tvora, Vichřice na 2 a víc,
    // tvor (nejdražší, v prohrávaném závodě má Hlídka přednost před tvorem o lucernu dražším), Lest, dobírání při malé ruce, zbytek Pomůcek a Prostředí.
    const chooseCard = (view, side, params, style) => {
        const me = view.p[side];
        const foe = view.p[1 - side];
        const budget = me.mana + (me.clover ? 1 : 0);
        const can = me.hand.filter(card => costOf(card) <= budget && canPlayKind(view, side, card));
        if (!can.length) return null;
        const foeT = foe.board.filter(c => visible(c) && !isEgg(c));
        const pick = (card) => ({ card, target: targetFor(view, side, card, params) });
        const pom = (pred) => can.filter(card => kindOf(card.id) === 'pomucka' && pred(K.OTHERS[card.id]));
        // 1. Pomůcka se zraněním, která porazí cenného tvora
        for (const card of pom(d => d.eff.dmg)) {
            const n = K.OTHERS[card.id].eff.dmg;
            const kill = foeT.filter(t => !has(t, 'nospell') && killable(t, n)).sort((x, y) => value(y) - value(x) || x.u - y.u)[0];
            if (kill && value(kill) >= 5) return { card, target: kill.u };
        }
        // 2. Vichřice, když porazí aspoň dva tvory
        for (const card of pom(d => d.eff.dmgAll)) {
            const n = K.OTHERS[card.id].eff.dmgAll;
            if (foe.board.filter(t => !isEgg(t) && !has(t, 'nospell') && killable(t, n)).length >= 2) return pick(card);
        }
        // 3. Tvor: nejdražší, pak nejcennější (když bot prohrává závod, Hlídka má přednost i před tvorem o lucernu dražším)
        if (me.board.length < R.BOARD_MAX) {
            const guardFirst = losing(view, side, params);
            const rank = (card) => costOf(card) + (guardFirst && (def(card.id).kw || []).includes('hlidka') ? 1.5 : 0);
            const worth = (card) => def(card.id).a + def(card.id).h + (params.rule ? skillGain(view, side, card) : 0);
            const cr = can.filter(card => ['tvor', 'vejce'].includes(kindOf(card.id))).sort((x, y) => rank(y) - rank(x) || worth(y) - worth(x) || x.u - y.u);
            if (cr.length) return pick(cr[0]);
        }
        // 4. Lest, která ještě není nastražená
        const lest = can.find(card => kindOf(card.id) === 'lest');
        if (lest) return { card: lest };
        // 5. Dobírání, když je ruka malá (nebo Encyklopedie se Věděním)
        for (const card of pom(d => d.eff.draw || (d.ved && d.ved.draw))) {
            const d = K.OTHERS[card.id];
            if (d.eff.revealSecrets && foe.secrets.some(x => !x.open)) return pick(card);
            if (me.hand.length <= 3 || (me.correct && d.ved && d.ved.draw)) return pick(card);
        }
        // 6. Prostředí, které pomůže víc tobě
        for (const card of can.filter(c => kindOf(c.id) === 'prostredi')) {
            if (view.env && view.env.id === card.id) continue;
            if (envGain(view, side, card.id) >= (params.smart ? 1 : 2)) return { card };
        }
        // 7. Posily a další Pomůcky
        for (const card of pom(() => true)) {
            const d = K.OTHERS[card.id];
            const e = d.eff;
            if (e.buff || e.temp) { if (me.board.some(c => !isEgg(c) && (!c.fr || has(c, 'rychly') || c.rt || e.rush))) return pick(card); continue; }
            if (e.healHero) { if (me.max0 - me.hp >= 4) return pick(card); continue; }
            if (e.freeze) { if (foeT.some(t => atkOf(view, t) >= 3)) return pick(card); continue; }
            if (e.manaNext !== undefined) return pick(card);
            if (e.dmg) { if (foeT.some(t => !has(t, 'nospell'))) return pick(card); continue; }
        }
        return null;
    };
    const canPlayKind = (view, side, card) => {
        const me = view.p[side];
        const kind = kindOf(card.id);
        if (kind === 'tvor' || kind === 'vejce') return me.board.length < R.BOARD_MAX;
        if (kind === 'lest') return me.secrets.length < R.SECRETS_MAX && !me.secrets.some(x => x.id === card.id);
        if (kind === 'pomucka') {
            // Pomůcka s cílem jen když je na koho mířit (Pomůcka se zraněním nemíří na Otužilce, i kdyby byl na poli sám)
            if (K.OTHERS[card.id].target) return playTargets(view, side, card).length > 0;
        }
        return true;
    };

    // Co útok tvora a udělá tvorovi d: out = kolik výdrže ubere, kills = porazí ho (bez toho, co bot nevidí)
    const strike = (view, a, d) => {
        const ignore = abOf(a).ignoreArmor;
        let out = atkOf(view, a) + lovOf(a, d) + (abOf(a).kick || 0);
        if (has(d, 'vejir')) out -= 2;
        if (has(d, 'pancir') && !ignore) out -= 1;
        if (has(d, 'svine') && !ignore) out -= 2;
        // Štít Ochrany jen v tahu soupeře, svého hráče teď nechrání
        if (d.sh && !ignore && !view.p[view.cur].board.includes(d)) out -= d.sh;
        const poison = has(a, 'jed') || (has(a, 'jedptaci') && d.g === 'ptak');
        return { out, kills: !(has(d, 'ocas') && !ignore) && !has(d, 'feign') && out > 0 && (poison || out >= d.h) };
    };
    // Výhra už tímhle tahem: hrdinovi neubírají jen útoky na něj, ale i jeho poražení tvorové (st.od.loss), a Hlídku jde nejdřív odklidit.
    // Vrací první útok takového pořadí, jinak null. Počítá jen s tím, co je na stole, Lsti soupeře bot nezná
    const finisher = (view, side, ready) => {
        const foe = view.p[1 - side];
        const loss = view.od ? view.od.loss : 0;
        const most = ready.reduce((n, c) => n + Math.max(atkOf(view, c), foe.board.length ? loss : 0) * (has(c, 'dvojity') ? 2 - c.at : 1), 0);
        if (most < foe.hp) return null;
        let steps = 0;
        const search = (now, hp, left) => {
            for (const a of left) {
                for (const u of attackTargets(now, side, a)) {
                    steps += 1;
                    if (steps > 3000) return null;
                    let next = now;
                    let rest = hp;
                    if (u === 'hero') rest -= atkOf(now, a);
                    else {
                        const d = now.p[1 - side].board.find(c => c.u === u);
                        if (isEgg(d)) continue;
                        const { out, kills } = strike(now, a, d);
                        if (kills) rest -= countsLoss(d) && !d.rb ? loss : 0;
                        if (kills ? d.rb : (out <= 0 && !d.sh) || has(d, 'ocas') || has(d, 'feign')) continue;
                        const board = kills ? now.p[1 - side].board.filter(c => c !== d) : now.p[1 - side].board.map(c => (c === d ? { ...d, h: d.h - Math.max(0, out), sh: 0 } : c));
                        next = { ...now, p: now.p.map((x, i) => (i === side ? x : { ...x, board })) };
                    }
                    const first = { type: 'attack', u: a.u, target: u };
                    if (rest <= 0) return first;
                    // Dvojitý útok podruhé jen na hrdinu: po boji s tvorem už na poli být nemusí
                    const again = u === 'hero' && has(a, 'dvojity') && a.at === 0 ? [{ ...a, at: 1 }] : [];
                    const others = [...left.filter(c => c !== a), ...again];
                    if (others.length && search(next, rest, others)) return first;
                }
            }
            return null;
        };
        return search(view, foe.hp, ready);
    };

    // --- Útok (jako v simulaci): smrtelný útok, jinak nejlepší výměna, jinak hrdina ---
    const chooseAttack = (view, side, params, style) => {
        const me = view.p[side];
        const foe = view.p[1 - side];
        const ready = me.board.filter(c => attackTargets(view, side, c).length && (params.rule || !onlyOpen(c)));
        if (!ready.length) return null;
        const faceDmg = ready.filter(c => heroAttackable(view, side, c)).reduce((n, c) => n + atkOf(view, c) * (has(c, 'dvojity') ? 2 - c.at : 1), 0);
        const win = params.finish ? finisher(view, side, ready) : null;
        if (win) return win;
        const race = params.race ? raceOf(view, side) : null;
        // Porazit tvora, který bota ohrožuje, má tím větší cenu, čím víc bot závod prohrává
        const threat = race ? 0.5 * Math.max(0, -race.lead) : 0;
        // Hodnota tvora v boji: s poraženým tvorem ztratí výdrž i jeho hrdina
        const price = (c) => value(c) + (params.rule && view.od && countsLoss(c) ? view.od.loss * 0.7 : 0);
        for (const a of ready) {
            const targets = attackTargets(view, side, a);
            const faceOk = targets.includes('hero');
            if (params.lethal && faceOk && faceDmg >= foe.hp) return { type: 'attack', u: a.u, target: 'hero' };
            const guarded = !faceOk && targets.every(u => u !== 'hero') && foe.board.some(c => has(c, 'hlidka') && visible(c)) && !has(a, 'prelet');
            // Kdo smí jen na odkryté, zaútočí, jen když se to vyplatí. Útok na hrdinu: hladový bot má pevnou hodnotu, ostatní podle síly útoku a náskoku v závodě. Kdo na hrdinu nesmí (Výpad), toho
            // chytřejší bot nechá stát, když se mu žádný útok na tvora nevyplatí
            const heroV = !faceOk ? ((race && !guarded) || onlyOpen(a) ? 0 : -Infinity) : (race ? atkOf(view, a) * 0.7 * (1 + 0.3 * race.lead) : 0.5) + (style.face || 0);
            let best = null;
            let bestV = heroV;
            const sane = faceOk ? [{ u: 'hero', v: heroV }] : [];
            for (const u of targets) {
                if (u === 'hero') continue;
                const d = foe.board.find(c => c.u === u);
                // Vejce útok nevrací. Má smysl, jen když ho tvorové, kteří ještě můžou útočit, dohromady v tomhle tahu rozbijí
                if (isEgg(d)) {
                    const all = ready.reduce((n, c) => n + (attackTargets(view, side, c).includes(u) ? atkOf(view, c) : 0), 0);
                    const v = all >= d.h ? value(d) * Math.min(1, atkOf(view, a) / d.h) : 0;
                    if (v > 0) sane.push({ u, v });
                    if (v > bestV) { bestV = v; best = u; }
                    continue;
                }
                const { out, kills } = strike(view, a, d);
                const dPoison = has(d, 'jed') || (has(d, 'jedptaci') && a.g === 'ptak');
                const back = params.rule && isOpen(d) ? 0 : atkOf(view, d) + (abOf(d).thorns || 0);
                const dies = !(has(a, 'first') && kills) && !(has(a, 'ocas') && !abOf(d).ignoreArmor) && back > 0 && (dPoison || back >= a.h);
                let v = (kills ? price(d) + (d.rb ? -3 : 0) : Math.max(0, out) * 0.3) - (dies ? price(a) : 0);
                if (kills) v += (atkOf(view, d) >= 4 ? 2 : 0) + threat * atkOf(view, d);
                if (v > 0) sane.push({ u, v });
                // Do Hlídky, kterou společně neporazí, chytřejší bot své tvory zbytečně nepošle
                if (guarded && race && v < 0 && ready.reduce((n, c) => n + (attackTargets(view, side, c).includes(u) ? atkOf(view, c) : 0), 0) < d.h) continue;
                if (guarded && !onlyOpen(a)) v += 100;
                if (v > bestV) { bestV = v; best = u; }
            }
            // Vynechaný lepší tah: druhá nejlepší rozumná možnost (útok, který se vyplatí, nebo útok na hrdinu)
            if (params.miss && sane.length > 1 && botRand(view, side, `utok${a.u}`) < params.miss) {
                return { type: 'attack', u: a.u, target: sane.sort((x, y) => y.v - x.v)[1].u };
            }
            if (best !== null) return { type: 'attack', u: a.u, target: best };
            if (faceOk) return { type: 'attack', u: a.u, target: 'hero' };
        }
        return null;
    };

    // --- Další akce bota v kterékoli fázi (nebo null, když bot nehraje) ---
    // view = Duel.view(state, side) (bot smí dostat i celý stav, rozhoduje ale jen podle toho, co je ve view)
    const botAction = (view, side, botId) => {
        const bot = botOf(botId);
        const params = LEVELS[bot.level] || LEVELS.medium;
        const style = STYLES[bot.style] || {};
        if (view.phase === 'over') return null;
        if (view.phase === 'mulligan') return view.p[side].mul ? null : { type: 'mulligan', side, cards: mulliganOf(view, side) };
        if (view.cur !== side) return null;
        if (view.phase === 'topic') return { type: 'topic', i: pickTopic(view, side, botId) };
        if (view.phase === 'question') return { type: 'answer', correct: answerOf(view, side, bot.acc) };
        const me = view.p[side];
        // Bot si po první kartě v tahu občas další nechá na příště, ale ne když prohrává závod. Los je podle počtu karet v ruce, takže ho útok nezmění
        const spent = me.mana < me.cap + (me.correct ? 1 : 0);
        const held = params.hold && spent && rndKey(me.bs || `bot${side}`, `${view.turn}|${me.hand.length}|necha`) < params.hold && !losing(view, side, params);
        const choice = held ? null : chooseCard(view, side, params, style);
        if (choice) {
            if (costOf(choice.card) > me.mana && me.clover) return { type: 'clover' };
            const action = { type: 'play', u: choice.card.u };
            if (choice.target !== undefined) action.target = choice.target;
            return action;
        }
        const attack = chooseAttack(view, side, params, style);
        if (attack) return attack;
        return { type: 'end' };
    };

    // --- Balíček bota (85.19, 85.23): stejná síla sbírky jako hráč, druhy podle povahy ---
    // opts: { seed, points (síla sbírky hráče bez výsledků), heroHp (výdrž hrdiny hráče), tiers: { B, V, S, L } (kolik druhů které
    // vzácnosti má hráč v balíčku, Balicek.tiersOf(balíček hráče), rozhodnuto v 85.0; bez něj RULES.BOT_TIERS, jen běžné a vzácné),
    // egg (vejce v balíčku hráče, Balicek.eggOf(balíček hráče): bot dostane stejně vzácné, bez něj žádné) }
    const speciesWeight = (id, style) => {
        const s = K.SPECIES[id];
        let w = 1;
        if (style.g && s.g === style.g) w += 4;
        for (const k of style.kw || []) if (s.kw.includes(k)) w += 2;
        for (const path of style.ab || []) {
            const [a, b] = path.split('.');
            if (s.ab[a] && (!b || s.ab[a][b] !== undefined)) w += 2;
        }
        return w;
    };
    const botDeck = (botId, opts = {}) => {
        const bot = botOf(botId);
        const style = STYLES[bot.style] || {};
        const seed = opts.seed || botId;
        let n = 0;
        const next = () => rndKey(seed, `balicek|${botId}|${n++}`);
        const tiers = opts.tiers || R.BOT_TIERS;
        const want = [];
        for (const t of ['L', 'S', 'V', 'B']) for (let k = 0; k < (tiers[t] || 0); k++) want.push(t);
        while (want.length < R.CREATURES) want.push('B');
        const chosen = [];
        for (const t of want.slice(0, R.CREATURES)) {
            let pool = K.SPECIES_IDS.filter(id => K.SPECIES[id].t === t && !chosen.includes(id));
            if (!pool.length) pool = K.SPECIES_IDS.filter(id => !chosen.includes(id));
            const total = pool.reduce((s, id) => s + speciesWeight(id, style), 0);
            let x = next() * total;
            let pickId = pool[pool.length - 1];
            for (const id of pool) { x -= speciesWeight(id, style); if (x < 0) { pickId = id; break; } }
            chosen.push(pickId);
        }
        // Body síly: hrdina stejný jako hráčův, zbytek na vlastní tvory (+1 výdrž), pak na jejich tělo (to, které se k druhu hodí) a nakonec
        // na naučené schopnosti (podle povahy bota), tu má jako u hráče jen tvor s posílením
        const heroHp = opts.heroHp || R.HERO_HP;
        let points = Math.max(0, (opts.points || 0) - Balicek.heroPoints(heroHp));
        const cards = chosen.map(id => ({ id, own: false, st: 1, src: 'bot' }));
        const order = Duel.shuffleBy(cards.map((c, i) => i), next);
        for (const i of order) if (points >= R.POINTS.own) { cards[i].own = true; points -= R.POINTS.own; }
        const one = (list) => list[Math.floor(next() * list.length)];
        const raise = (key, step, choose) => { for (const i of order) if (cards[i].own && (key === 'vy' || cards[i].vy) && points >= step - 1e-9) { cards[i][key] = choose(cards[i].id); points -= step; } };
        raise('vy', R.POINTS.body, id => K.bodyHint(id) || one(Object.keys(R.BODY)));
        raise('sk', R.POINTS.skill, () => one([...Object.keys(R.SKILLS), ...(style.sk || []), ...(style.sk || [])]));
        // Ostatní karty ze všech jako u hráče (85.45), jen druh podle povahy přichází častěji
        const others = Losovani.othersOf(`${seed}|${botId}`, R.OTHERS - (K.EGGS[opts.egg] ? 1 : 0), style.others);
        if (K.EGGS[opts.egg]) others.push(opts.egg);
        const hero = { name: bot.name, hp: heroHp, m: 0, ob: [], bot: botId };
        return { name: bot.name, hero, deck: [...cards, ...others.map(id => ({ id }))], topics: bot.topics, bot: botId, bs: `${seed}|bot|${botId}`, advice: 0 };
    };

    // Dohraje hru, ve které hrají jen boti (simulace a testy): bots = [id bota strany 0, id bota strany 1]. Mění stav na místě
    // (Duel.applyMut, bez kopie) a bot dostává celý stav místo view, aby byla simulace rychlá (rozhoduje stejně, test to hlídá).
    // Vrací stav. maxSteps je pojistka proti zacyklení.
    const playBots = (state, bots, maxSteps = 4000) => {
        for (let step = 0; step < maxSteps && state.phase !== 'over'; step++) {
            const side = state.phase === 'mulligan' ? (state.p[0].mul ? 1 : 0) : state.cur;
            const action = botAction(state, side, bots[side]);
            const error = Duel.applyMut(state, action);
            if (error) throw new Error(`Bot zahrál neplatný tah (${error}): ${JSON.stringify(action)}`);
        }
        return state;
    };

    return { LEVELS, STYLES, SIM_BOT, raceOf, value, botAction, botDeck, answerOf, mulliganOf, pickTopic, chooseCard, chooseAttack, envGain, playBots };
});
