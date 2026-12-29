// Zvuk ve hře (docs/sovicka/173-hudba.md), část app.js: volba Všechno, Jen hudba, Jen zvuky, Nic, zvlášť pro každou hru. Tlačítko
// s ikonou podle volby je v hlavičce aplikace (nabídka i lobby hry), v Karetním duelu, který hlavičku zakrývá, vedle křížku, ve hře Dobývání v rohu mapy.
// Vypnutý zvuk celé aplikace (Nastavení) má přednost: okno to řekne a nabídne ho zapnout.
(function (root, factory) {
    const api = factory(typeof module === 'object' && module.exports ? require('./hudba.js') : root.MudrlantHudba);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantHudbaUi = api;
})(typeof self !== 'undefined' ? self : this, (Hudba) => {
    'use strict';
    const KEY = 'mudrlant.zvukHry'; // { volba: { hra: id }, poradi: { hra: { rest, last } } }
    // Obrazovka hry → název v okně. Hra bez skladeb (v Hudba.SONGS není) má jen Zvuky zapnuté a vypnuté
    const GAMES = { duel: 'v\u00a0Karetním duelu', conquest: 'v\u00a0Dobývání' };
    const MODES = [
        { id: 'vse', icon: 'volume-2', name: 'Všechno', text: 'Hraje hudba i\u00a0zvuky hry', music: true, effects: true },
        { id: 'hudba', icon: 'music', name: 'Jen hudba', text: 'Zvuky hry jsou vypnuté', music: true, effects: false },
        { id: 'zvuky', icon: 'music-off', name: 'Jen zvuky', text: 'Hudba je vypnutá', music: false, effects: true },
        { id: 'nic', icon: 'volume-x', name: 'Nic', text: 'Hra je úplně potichu', music: false, effects: false }
    ];
    const PLAIN = [{ ...MODES[0], name: 'Zapnuto', text: 'Zvuky hry hrají', music: false }, { ...MODES[3], name: 'Vypnuto' }];
    const modesOf = (game) => (Hudba.SONGS[game] ? MODES : PLAIN);
    const modeOf = (saved, game) => { const id = ((saved && saved.volba) || {})[game]; return modesOf(game).find(mode => mode.id === id) || modesOf(game)[0]; };

    const CELL = 'flex min-h-[4.5rem] w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-2 text-center active:scale-95';
    const ON = 'border-brand-600 bg-brand-50 text-brand-800 dark:border-brand-400 dark:bg-brand-900/40 dark:text-brand-100';
    const OFF = 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';
    const windowHtml = (game, saved, sound) => (sound ? `<div data-zvuk-volby role="radiogroup" aria-labelledby="dialog-title" class="grid grid-cols-2 gap-2">
            ${modesOf(game).map(mode => { const on = mode.id === modeOf(saved, game).id; return `<button type="button" role="radio" aria-checked="${on}" data-zvuk-volba="${mode.id}" class="${CELL} ${on ? ON : OFF}"><i data-lucide="${mode.icon}" class="h-6 w-6"></i><span class="text-[15px] font-black leading-tight">${mode.name}</span><span class="text-[12px] font-semibold leading-tight text-slate-600 dark:text-slate-300">${mode.text}</span></button>`; }).join('')}
        </div>
        <p class="mt-3 text-center text-[12px] font-semibold text-slate-600 dark:text-slate-300">Platí jen ${GAMES[game]}.</p>`
        : `<div data-zvuk-vypnuty class="flex flex-col items-center gap-3 text-center">
            <i data-lucide="volume-x" class="h-10 w-10 text-slate-500 dark:text-slate-400"></i>
            <p class="text-[15px] font-bold leading-snug text-slate-700 dark:text-slate-200">Zvuk je vypnutý v\u00a0celé aplikaci. Nehraje proto hudba ani zvuky žádné hry.</p>
            <button type="button" data-zvuk-zapnout class="btn-3d flex min-h-[3rem] w-full items-center justify-center rounded-2xl bg-brand-600 px-4 font-black text-white">Zapnout zvuk v\u00a0celé aplikaci</button>
        </div>`);

    // ctx: { Sound, screen(), playing() = hra, ve které běží partie, nebo '', readJson, writeJson, showDialog, closeDialog, renderIcons, ranks, doc }
    const create = (ctx) => {
        const { Sound } = ctx;
        const doc = ctx.doc || document;
        const saved = () => { const value = ctx.readJson(KEY); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; };
        // Volba se čte při každém zvuku, proto je i v paměti
        let volba = saved().volba || {};
        const mode = (game) => modeOf({ volba }, game);
        const here = () => (GAMES[ctx.screen()] ? ctx.screen() : '');
        const player = Hudba.create({
            Sound, playing: ctx.playing, here: (game) => ctx.screen() === game, on: (game) => mode(game).music, ranks: ctx.ranks,
            load: () => saved().poradi, save: (poradi) => ctx.writeJson(KEY, { ...saved(), poradi })
        });
        Sound.mute(() => Boolean(here()) && !mode(here()).effects);

        const paint = (button, game) => {
            const now = Sound.prefs().sound ? mode(game) : { ...MODES[3], id: 'vypnuto', name: 'vypnutý v\u00a0celé aplikaci' };
            if (button.dataset.zvukHry === now.id) return;
            button.dataset.zvukHry = now.id;
            button.setAttribute('aria-label', `Zvuk ${GAMES[game]}: ${now.name}`);
            button.title = `Zvuk: ${now.name}`;
            button.innerHTML = `<i data-lucide="${now.icon}" class="h-5 w-5"></i>`;
            ctx.renderIcons(button);
        };
        const sync = () => {
            const game = here();
            const head = doc.getElementById('btn-zvuk-hry');
            if (head) { head.classList.toggle('hidden', !game); head.classList.toggle('flex', Boolean(game)); if (game) paint(head, game); }
            // Dobývání je bez hlavičky aplikace: tlačítko je v rohu mapy (conquest-deska.js) a v liště rozcestníku (conquest-menu.js)
            const map = game === 'conquest' ? doc.querySelector('#conquest-game [data-zvuk-hry], #conquest-hub [data-zvuk-hry]') : null;
            if (map) paint(map, game);
            // Rozehraný duel hlavičku zakrývá: tlačítko dostane jeho plocha (duel-deska-ui.js shell)
            const table = game === 'duel' ? doc.querySelector('.du:not(.du-float-box) > [data-du-wrap]') : null;
            if (table) {
                let button = table.querySelector('.du-zvuk');
                if (!button) {
                    button = doc.createElement('button');
                    button.type = 'button';
                    button.className = 'du-round du-zvuk';
                    button.setAttribute('data-zvuk-hry', '');
                    table.insertBefore(button, table.querySelector('.du-modal'));
                }
                paint(button, game);
            }
            player.sync();
        };
        const open = () => {
            const game = here();
            if (!game) return;
            ctx.showDialog(`Zvuk ${GAMES[game]}`, windowHtml(game, { volba }, Sound.prefs().sound), { onClick: (event) => {
                if (event.target.closest('[data-zvuk-zapnout]')) { Sound.set({ sound: true }); sync(); open(); return; }
                const pick = event.target.closest('[data-zvuk-volba]');
                if (!pick) return;
                volba = { ...volba, [game]: pick.dataset.zvukVolba };
                ctx.writeJson(KEY, { ...saved(), volba });
                ctx.closeDialog();
                sync();
                Sound.play('snap'); // slyšet je, jen když hráč zvuky nechal
            } });
        };
        // Klepnutí patří jen tlačítku: plocha duelu pod ním by jinak zrušila výběr karty nebo přeskočila animaci
        doc.addEventListener('click', (event) => {
            if (!event.target.closest || !event.target.closest('[data-zvuk-hry]')) return;
            event.preventDefault();
            event.stopPropagation();
            open();
        }, { capture: true });
        return { sync, open, mode, music: player.state };
    };

    return { KEY, GAMES, MODES, modesOf, modeOf, windowHtml, create };
});
