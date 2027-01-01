// Zlatá otázka v rozhraní, část app.js (pravidla a stav má gold.js): zlatá karta při přípravě otázky, trojnásobek XP, štítek
// a bublina, zlaté střípky ve výsledku a Zlatá truhla. app.js volá create(ctx) na místě, kde kód dřív byl: ctx dává pomocníky
// a stav app.js (sdílený stav se čte i zapisuje přes ctx). Načítá se v index.html před app.js. Žádné inline styly (CSP).
(function (root, create) {
    if (typeof module === 'object' && module.exports) module.exports = { create };
    else root.MudrlantGoldUi = { create };
})(typeof self !== 'undefined' ? self : this, (ctx) => {
    'use strict';
    const {
        announce, appContent, grantBadges, levelProgress, loadProgress, Modes, openChestOverlay, readJson, renderIcons, saveProgress, Sound,
        writeJson, closeDialog, dialogBackButton, showDialog, touchTip
    } = ctx;
    // --- Zlatá otázka (gold.js): zhruba jednou za 50 otázek zlatá karta, trojnásobek XP, zlatý střípek a z pěti střípků Zlatá truhla ---
    // Rozhoduje se při přípravě otázky (runRound, Bleskovka a Přežití: rollGold) a výsledek se ukládá s kolem (round.gold), takže zlatá otázka
    // zůstane zlatá i po překreslení nebo návratu k dnešní otázce. Výzva a zápas turnaje: ze semínka výzvy (oba hráči stejně), body se nemění.
    // Vzhled dodá paintGold po vykreslení otázky (třídy karty, štítek, bublina při první zlaté otázce v životě) a výsledku (řádek se střípky);
    // jiskřičky a let střípku jsou element.animate (při omezeném pohybu nic), zvuky gold a shard ze sound.js. Zlatá truhla se otevírá
    // stejným oknem jako Truhla Mudrlanta (openChestOverlay(true)).
    const Gold = window.MudrlantGold || null;
    const loadGold = () => (Gold ? Gold.parse(readJson(Gold.KEY)) : null);
    const saveGold = (state) => { if (Gold) writeJson(Gold.KEY, state); };
    const stillMotion = () => Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const GOLD_XP_LABEL = 'za zlatou otázku (3× XP)';
    // Je další otázka zlatá? kind = mode (daily, practice, blitz, survival z místního počítadla; challenge ze semínka); jiné hry zlatou nemají
    const rollGold = (kind = ctx.mode) => {
        if (!Gold) return false;
        if (kind === 'challenge') return Boolean(ctx.challenge && Gold.isChallengeGold(ctx.challenge.seed, ctx.challenge.count, ctx.challenge.index));
        if (!Gold.LOCAL_MODES.includes(kind)) return false;
        const result = Gold.roll(loadGold());
        saveGold(result.state);
        return result.gold;
    };
    // Efekty jen v paměti (ne v uloženém kole), po obnovení stránky se nic nepřehraje: kolo, které už zlatě vstoupilo (zvuk), kolo s bublinou
    // vysvětlení (dokud ji hráč nezavře) a kolo, jehož střípek má po vykreslení výsledku přiletět do počítadla
    let goldShownRound = null;
    let goldBubbleRound = null;
    let goldFxRound = null;
    // Karta otázky: panel s popisem a nápovědami (i Bleskovka a Přežití), mapa otázky Ukaž na mapě, karta Seřaď a Odhadni
    const goldCardOf = (root) => {
        // V Přežití je po odpovědi místo panelu otázky karta odpovědi: zlatá zůstane i ona
        const panel = root.querySelector('#hint-tab-panel') || (ctx.screen === 'mode' ? root.querySelector('#result-tab-panel') : null);
        if (panel) return panel;
        const map = root.querySelector('[data-map-question]');
        return map ? map.closest('section') : root.querySelector('[data-numeric-question] > section');
    };
    const paintGold = () => {
        if (!Gold || !ctx.round || !ctx.round.gold || !ctx.current) return;
        const root = appContent.firstElementChild;
        if (!root) return;
        if (ctx.round.answered && ctx.screen !== 'mode') { paintGoldResult(root); return; }
        const card = goldCardOf(root);
        if (!card) return;
        root.classList.add('gold-screen');
        // Mapa si nechá své pozadí (moře), dostane jen zlatý rámeček a třpyt; ostatní karty i zlatou fólii
        const map = Boolean(card.querySelector('[data-map-question]'));
        card.classList.add(map ? 'gold-frame' : 'gold-card');
        const texture = Gold.textureUrl();
        if (texture && !map) { card.classList.add('gold-texture'); card.style.setProperty('--gold-texture', `url("${texture}")`); }
        let ribbon = card.previousElementSibling && card.previousElementSibling.matches('[data-gold-ribbon]') ? card.previousElementSibling : null;
        if (!ribbon) {
            card.insertAdjacentHTML('beforebegin', Gold.ribbonHtml());
            ribbon = card.previousElementSibling;
            // Řádek štítku má nulovou výšku a záporný okraj vyrovná mezeru sloupce: karta zůstane, kde byla, štítek sedí na jejím okraji
            ribbon.style.marginBottom = `${-(parseFloat(getComputedStyle(root).rowGap) || 0)}px`;
            renderIcons(ribbon);
        }
        if (goldShownRound !== ctx.round) {
            goldShownRound = ctx.round;
            card.classList.add('gold-enter');
            ribbon.querySelector('.gold-ribbon').classList.add('gold-enter');
            if (Sound) Sound.play('sazky-zlata-otazka');
            // Vysvětlení při první zlaté otázce, ne ve výzvě a zápasu turnaje (čas tam rozhoduje při shodě); vysvětlí se pak v běžné hře
            const state = loadGold();
            if (!state.intro && ctx.mode !== 'challenge') { saveGold(Gold.markIntro(state)); goldBubbleRound = ctx.round; }
        }
        if (goldBubbleRound === ctx.round && !ctx.round.answered && !ribbon.querySelector('#gold-bubble')) {
            ribbon.insertAdjacentHTML('beforeend', Gold.bubbleHtml());
            renderIcons(ribbon);
            ribbon.querySelector('[data-gold-bubble-close]').addEventListener('click', () => {
                goldBubbleRound = null;
                const bubble = document.getElementById('gold-bubble');
                if (bubble) bubble.remove();
            });
        }
    };
    // Výsledek zlaté otázky: řádek se střípky pod verdiktem; hned po odpovědi z verdiktu vyletí jiskřičky a střípek přiletí do počítadla
    const paintGoldResult = (root) => {
        if (root.querySelector('[data-gold-result]')) return;
        const verdict = root.querySelector('[data-verdict]');
        if (!verdict) return;
        const outcome = ctx.round.goldOutcome || { shard: false, chest: false, filled: loadGold().shards };
        const fx = goldFxRound === ctx.round && outcome.shard && !stillMotion();
        verdict.insertAdjacentHTML('afterend', Gold.resultHtml({ correct: ctx.round.correct, shard: outcome.shard, filled: outcome.filled, ready: loadGold().ready, fresh: fx ? outcome.filled - 1 : -1 }));
        renderIcons(root);
        if (goldFxRound !== ctx.round) return;
        goldFxRound = null;
        if (!outcome.shard) return;
        // Pátý střípek: Zlatá truhla se sama otevře (ve výzvě a zápasu turnaje ne, ať hra plyne; čeká ve výsledku a v Mém postupu)
        const shown = ctx.round;
        const landed = () => { if (Sound) Sound.play('vysledky-strepek'); if (outcome.chest && ctx.mode !== 'challenge') setTimeout(() => { if (ctx.screen === 'round' && ctx.round === shown && !document.getElementById('dialog-overlay')) openChestOverlay(true); }, 700); };
        if (!fx) { landed(); return; }
        const slot = root.querySelector('[data-gold-fresh]');
        const owl = verdict.querySelector('img') || verdict;
        // Až výsledek z větší části prolne (fade-in), vyletí jiskřičky a střípek
        setTimeout(() => {
            if (!owl.isConnected) return;
            const box = owl.getBoundingClientRect();
            const from = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
            goldSparkles(from);
            goldFly(from, slot, landed);
        }, 220);
    };
    // Vrstva efektů přes celou obrazovku (jiskřičky a letící střípek), bez klepnutí
    const goldLayer = () => {
        let layer = document.getElementById('gold-fx');
        if (!layer) {
            layer = document.createElement('div');
            layer.id = 'gold-fx';
            layer.className = 'gold-fx';
            layer.setAttribute('aria-hidden', 'true');
            document.body.appendChild(layer);
        }
        return layer;
    };
    const goldSparkles = (from) => {
        if (stillMotion() || !document.body.animate) return;
        const layer = goldLayer();
        Gold.burst(20).forEach(spark => {
            const el = document.createElement('span');
            el.className = spark.kind === 'dot' ? 'gold-spark gold-spark-dot' : 'gold-spark';
            el.style.width = `${spark.size}px`;
            el.style.height = `${spark.size}px`;
            layer.appendChild(el);
            const at = (dx, dy) => `translate(${Math.round(from.x + dx - spark.size / 2)}px, ${Math.round(from.y + dy - spark.size / 2)}px)`;
            const animation = el.animate([
                { transform: `${at(0, 0)} scale(0.2)`, opacity: 1 },
                { transform: `${at(spark.x, spark.y)} scale(1.1) rotate(${spark.rotate / 2}deg)`, opacity: 1, offset: 0.45 },
                { transform: `${at(spark.x * 1.12, spark.y + spark.fall)} scale(0.35) rotate(${spark.rotate}deg)`, opacity: 0 }
            ], { duration: spark.duration, delay: spark.delay, easing: 'cubic-bezier(0.2, 0.75, 0.35, 1)', fill: 'both' });
            animation.onfinish = () => el.remove();
            animation.oncancel = () => el.remove();
        });
    };
    // Střípek přiletí do okénka slot (počítadlo), pak se okénko rozzáří; done = po dosednutí
    const goldFly = (from, slot, done) => {
        const finish = () => {
            if (slot && slot.isConnected) { slot.classList.add('gold-slot-full', 'gold-slot-pop'); slot.removeAttribute('data-gold-fresh'); }
            done();
        };
        if (!slot || stillMotion() || !document.body.animate) { finish(); return; }
        const target = slot.getBoundingClientRect();
        const size = 32;
        const flyer = document.createElement('span');
        flyer.className = 'gold-flyer';
        flyer.style.width = `${size}px`;
        flyer.style.height = `${size}px`;
        flyer.innerHTML = Gold.shardHtml('block h-full w-full');
        goldLayer().appendChild(flyer);
        const to = { x: target.left + target.width / 2, y: target.top + target.height / 2 };
        const animation = flyer.animate(Gold.flightPath(from, to, { size, endSize: target.width }), { duration: 1000, delay: 120, easing: 'cubic-bezier(0.4, 0, 0.3, 1)', fill: 'both' });
        animation.onfinish = () => { flyer.remove(); finish(); };
        animation.oncancel = () => { flyer.remove(); finish(); };
    };
    // Odpověď na zlatou otázku v běžné hře (awardXp): střípek, počítadla, odznaky Zlatokop; vrátí řádek XP navíc (dvojnásobek základu)
    const goldAnswer = (counters, baseXp) => {
        if (!Gold || !ctx.round || !ctx.round.gold || ctx.round.goldOutcome) return null;
        const result = Gold.answer(loadGold(), { correct: ctx.round.correct, hints: Math.max(0, (ctx.round.hintLevel || 1) - 1) });
        saveGold(result.state);
        ctx.round.goldOutcome = { shard: result.shard, chest: result.chest, filled: result.filled };
        if (ctx.round.correct) counters.goldCorrect = (counters.goldCorrect || 0) + 1;
        if (result.shard) goldFxRound = ctx.round;
        const xp = Gold.xpBonus(baseXp);
        return xp ? { label: GOLD_XP_LABEL, xp } : null;
    };
    // Bleskovka a Přežití: střípek hned po odpovědi do okénka nad hrou (výsledek otázky nemají); XP navíc se připíše na konci hry
    const goldModeAnswer = (game, correct) => {
        if (!Gold || !ctx.round || !ctx.round.gold || ctx.round.goldOutcome) return;
        const result = Gold.answer(loadGold(), { correct, hints: 0 });
        saveGold(result.state);
        ctx.round.goldOutcome = { shard: result.shard, chest: result.chest, filled: result.filled };
        game.gold = (game.gold || 0) + 1;
        if (correct) {
            game.goldXp = (game.goldXp || 0) + Gold.xpBonus(Modes.MODES[game.kind].xpPer);
            game.goldShards = (game.goldShards || 0) + (result.shard ? 1 : 0);
            const progress = loadProgress();
            progress.counters.goldCorrect = (progress.counters.goldCorrect || 0) + 1;
            const titles = grantBadges(progress);
            saveProgress(progress);
            announce(levelProgress(progress.xp).level, levelProgress(progress.xp).level, titles);
        }
        if (!result.shard) return;
        const button = appContent.querySelector(`[data-action="mode-choice"][data-index="${game.picked}"]`);
        const box = (button || appContent).getBoundingClientRect();
        const from = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
        showGoldHud(result.filled, from);
    };
    // Okénko se střípky nad hrou: střípek do něj přiletí, pak okénko zmizí
    let goldHudTimer = null;
    const showGoldHud = (filled, from) => {
        const old = document.getElementById('gold-hud');
        if (old) old.remove();
        clearTimeout(goldHudTimer);
        const still = stillMotion();
        document.body.insertAdjacentHTML('beforeend', Gold.hudHtml(filled, still ? -1 : filled - 1));
        const hud = document.getElementById('gold-hud');
        // Na řádek s časem (životy): mezi ně a počet správných, nic důležitého nezakryje
        const status = appContent.querySelector('[data-mode-timer], [data-mode-lives]');
        if (status) { const row = status.getBoundingClientRect(); hud.style.top = `${Math.round(row.top + row.height / 2 - hud.offsetHeight / 2)}px`; }
        goldSparkles(from);
        goldFly(from, hud.querySelector('[data-gold-fresh]'), () => { if (Sound) Sound.play('vysledky-strepek'); });
        goldHudTimer = setTimeout(() => {
            if (!hud.isConnected) return;
            if (still || !hud.animate) { hud.remove(); return; }
            hud.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).onfinish = () => hud.remove();
        }, still ? 1600 : 2000);
    };
    // XP za zlaté otázky Bleskovky a Přežití se přidá k XP hry (mimo denní strop režimu, zlatá je vzácná)
    const withGoldXp = (xp, game) => (game && game.goldXp ? { ...xp, total: xp.total + game.goldXp, parts: [...xp.parts, { label: game.gold > 1 ? 'za zlaté otázky (3× XP)' : GOLD_XP_LABEL, xp: game.goldXp }] } : xp);
    // Řádek střípků ve výsledku Bleskovky a Přežití (jen když v hře padla zlatá otázka nebo truhla čeká)
    const goldModeResult = (game) => {
        const hud = document.getElementById('gold-hud');
        if (hud) hud.remove();
        if (!Gold || !(game.gold || loadGold().ready)) return '';
        const state = loadGold();
        const won = game.goldShards || 0;
        return Gold.resultHtml({ correct: won > 0, shard: won > 0, filled: state.ready ? Gold.SHARDS : state.shards, ready: state.ready,
            title: won ? `Z této hry máš ${won === 1 ? 'zlatý střípek' : `${won} ${won <= 4 ? 'zlaté střípky' : 'zlatých střípků'}`}` : game.gold ? 'Zlatá otázka tentokrát bez střípku' : 'Zlatá truhla čeká',
            text: state.ready ? 'Pět střípků je pohromadě. Otevři Zlatou truhlu!' : Gold.leftText(state.shards) });
    };
    // Okno Zlatá otázka (Můj postup → dlaždice Zlaté střípky, tip): pravidla, střípky, statistiky, čekající truhla
    const openGoldInfo = () => {
        if (!Gold) return;
        touchTip('gold');
        showDialog('Zlaté střípky', `${Gold.infoHtml(loadGold())}${dialogBackButton('mt-2.5')}`, {
            onClick: (event) => { if (event.target.closest('[data-gold-open]')) { closeDialog(); openChestOverlay(true); } }
        });
        renderIcons(document.getElementById('dialog-overlay'));
    };

    return { Gold, goldAnswer, goldModeAnswer, goldModeResult, loadGold, openGoldInfo, paintGold, rollGold, saveGold, withGoldXp };
});
