// Zvuky ve hře (docs/sovicka/170-zvuky-v-kvizech.md), část app.js: kdy se která skupina zvuků ze zvuky.js stáhne (jen když je potřeba) a zvuky,
// které patří víc hrám: řada správných odpovědí, medaile v pořadí, dohraná hra dne, konec zápasu turnaje a výzva od kamaráda.
// Zvuky jedné hry volá její vlastní soubor přímo přes sound.js (play hned, follow až po tónu odpovědi).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantZvukyHra = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const TOUR_KEY = 'mudrlant.zvukTurnaj'; // vyřešené zápasy, jejichž zvuk už zazněl
    const TOUR_KEEP = 20;
    // Obrazovka hry → skupiny zvuků, které se stáhnou s jejím otevřením
    const SCREENS = {
        round: ['sazky'], quiz: ['sazky'], mode: ['sazky'], 'challenge-done': ['sazky', 'turnaj'], 'mapa-hra': ['mapa'], mystery: ['tajemna'], boss: ['boss'], chain: ['retez'], sorting: ['razeni'],
        vahy: ['vahy'], 'hadej-co': ['hadej'], 'hadej-kde': ['hadej'], puzzle: ['skladacka'], conquest: ['dobyvani']
    };
    const EARLY = ['otazky', 'vysledky', 'den', 'pratele']; // zazní kdekoli: na pozadí chvíli po spuštění
    const EARLY_MS = 3000;
    const DAY_MS = 500; // hra dne se zapíše až po výpočtu XP
    // Po kolikáté správné odpovědi za sebou který zvuk ('' = žádný)
    const runSound = (run) => (run === 3 ? 'otazky-serie3' : run >= 5 ? 'otazky-serie5' : '');

    // ctx: Sound (sound.js nebo null), screen() název obrazovky, dnes() ovladač záložky Dnes (dnes-ui.js), today(), readJson, writeJson, doc
    const create = (ctx) => {
        const { Sound } = ctx;
        const doc = ctx.doc || (typeof document !== 'undefined' ? document : null);
        const later = ctx.setTimeout || ((fn, ms) => setTimeout(fn, ms));
        const follow = (name) => (Sound && name ? Sound.follow(name) : false);
        const prepare = (group) => { if (Sound) Sound.prepare(group); };

        // --- Stahování: s vypnutými zvuky si sound.js skupiny jen zapamatuje a stáhne je po zapnutí ---
        let shown = '';
        let early = false;
        const screen = (name) => {
            if (!Sound) return;
            if (!early) { early = true; later(() => EARLY.forEach(prepare), EARLY_MS); }
            if (name === shown) return;
            shown = name;
            (SCREENS[name] || []).forEach(prepare);
        };

        // --- Odpověď: po tónu správně zazní řada, nebo prodloužená série dní (ta má přednost) ---
        let run = 0;
        const answered = (correct, { day = false } = {}) => {
            run = correct ? run + 1 : 0;
            follow(correct ? (day ? 'vysledky-serie-dne' : runSound(run)) : '');
        };

        // --- Hry dne: co přibylo od posledního pohledu na záložku Dnes ---
        const gameDone = () => {
            const dnes = ctx.dnes();
            if (!Sound || !dnes || !dnes.seen()) return;
            const before = dnes.seen();
            later(() => {
                const now = dnes.collect();
                const old = before.day === ctx.today() ? before.keys : [];
                if (!now.done.some(item => !old.includes(item.key))) return;
                follow(now.done.length >= now.total ? 'den-vse-hotovo' : 'den-hra-hotova');
            }, DAY_MS);
        };

        // --- Medaile v pořadí: zazní, když moje medaile ve výsledku dopadne (animace medaileJa), na jedné obrazovce jednou za den ---
        const medals = new Set();
        if (doc && doc.addEventListener) doc.addEventListener('animationstart', (event) => {
            if (event.animationName !== 'medaileJa' || ctx.screen() === 'home') return;
            const key = `${ctx.today()}:${ctx.screen()}`;
            if (medals.has(key)) return;
            medals.add(key);
            follow('vysledky-medaile');
        });

        // --- Turnaj: výsledek zápasu jednou, ať ho hráč zjistí hned po dohrání, nebo až později v okně turnaje ---
        const tournament = (tid, info) => {
            if (!info || !['won', 'lost'].includes(info.step) || !info.matchId) return;
            const key = `${tid}:${info.matchId}`;
            const heard = ctx.readJson(TOUR_KEY);
            const list = Array.isArray(heard) ? heard : [];
            if (list.includes(key)) return;
            ctx.writeJson(TOUR_KEY, [...list, key].slice(-TOUR_KEEP));
            follow(info.step === 'lost' ? 'turnaj-vyrazeni' : !info.final ? 'turnaj-postup' : info.third ? 'vysledky-medaile' : 'turnaj-vitez');
        };

        // --- Výzvy, které na mě čekají: zazní nová (po spuštění i první načtené, když už je zvuk probuzený klepnutím) ---
        const invites = new Set();
        const incoming = (ids) => {
            const fresh = ids.filter(id => !invites.has(id));
            fresh.forEach(id => invites.add(id));
            if (fresh.length) follow('pratele-vyzva');
        };

        return { screen, prepare, answered, gameDone, tournament, incoming };
    };

    return { SCREENS, EARLY, TOUR_KEY, runSound, create };
});
