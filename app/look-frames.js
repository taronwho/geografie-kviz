// Nastavení → Profil: rámeček profilu kolem obrázku hráče (CSS třídy .frame-* v src/input.css, výběr v okně look-ramecky-okno-ui.js)
// a titul u jména (úroveň, nic, nebo získaný odznak). Obrázky hráče (postavičky a emoji) vybírá Profil sám (app.js), jejich katalog je v look.js. Používá MudrlantLook (look.js).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(root.MudrlantLook || (isNode ? require('./look.js') : null), root.MudrlantCore || (isNode ? require('./quiz-core.js') : null));
    if (isNode) module.exports = api;
    else root.MudrlantLookFrames = api;
})(typeof self !== 'undefined' ? self : this, (Look, Core) => {
    'use strict';
    const HEADING = 'text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400';
    const SHORT = { zadny: 'Bez', bronz: 'Bronz', stribro: 'Stříbro', zlato: 'Zlato', vavrin: 'Vavřín', plamen: 'Plamen', diamant: 'Diamant', medailista: 'Medaile', 'mistr-turnaje': 'Mistr',
        // Rámečky za sérii dní (look.js STREAK_FRAMES)
        jiskra: 'Jiskra', stovka: 'Stovka', 'vecny-ohen': 'Oheň',
        // Rámečky ligových sezón (look.js LEAGUE_FRAMES)
        'liga-stribro': 'Stříbrná', 'liga-zlato': 'Zlatá', 'liga-platina': 'Platinová', 'liga-diamant': 'Diamantová', 'liga-mistr': 'Mistrovská' };
    // Liga Karetního duelu a cíle ve hře (look.js DUEL_FRAMES, GOAL_FRAMES)
    Object.assign(SHORT, { 'duel-stribro': 'Duel stříbro', 'duel-zlato': 'Duel zlato', 'duel-platina': 'Duel platina', 'duel-diamant': 'Duel diamant', 'duel-mistr': 'Duel mistr',
        hnizdo: 'Hnízdo', 'plny-les': 'Plný les', 'bajna-kridla': 'Bájná křídla', 'karetni-vejir': 'Vějíř', 'karetni-koruna': 'Koruna', 'srdce-robota': 'Srdce',
        bublinky: 'Bublinky', 'zlate-koste': 'Zlaté koště', arena: 'Aréna', poklad: 'Poklad' });
    // Rámeček za celé album sbírky (album.js)
    SHORT.sberatel = 'Sběratel';
    // Rámečky za pozvané kamarády a prestiž (look.js PERK_FRAMES)
    Object.assign(SHORT, { pratelsky: 'Přátelský', parta: 'Parta', prestiz: 'Prestiž' });
    // Obrázkové rámečky (look.js ART_FRAMES)
    Object.assign(SHORT, { ohen: 'Ohnivý', more: 'Vlna', soukoli: 'Soukolí', galaxie: 'Galaxie', 'kralovsky-vavrin': 'Král. vavřín', blesk: 'Blesk', led: 'Led', drak: 'Drak', 'duha-mracky': 'Duha', ruze: 'Růže' });
    // Rámečky sezóny (look.js SEASON_FRAMES: měsíc, SEASON_MID_FRAMES: čím je druhý rámeček měsíce ozdobený)
    Object.assign(SHORT, { 'sezona-01': 'Leden', 'sezona-02': 'Únor', 'sezona-03': 'Březen', 'sezona-04': 'Duben', 'sezona-05': 'Květen', 'sezona-06': 'Červen',
        'sezona-07': 'Červenec', 'sezona-08': 'Srpen', 'sezona-09': 'Září', 'sezona-10': 'Říjen', 'sezona-11': 'Listopad', 'sezona-12': 'Prosinec',
        'sezona-01-b': 'Rampouchy', 'sezona-02-b': 'Masky', 'sezona-03-b': 'Sněženky', 'sezona-04-b': 'Kapky', 'sezona-05-b': 'Máj', 'sezona-06-b': 'Slunečnice',
        'sezona-07-b': 'Pláž', 'sezona-08-b': 'Noc', 'sezona-09-b': 'Pastelky', 'sezona-10-b': 'Draci', 'sezona-11-b': 'Lampiony', 'sezona-12-b': 'Perníčky' });
    const escapeHtml = (text) => Core && Core.escapeHtml ? Core.escapeHtml(text) : String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

    // Třídy rámečku pro obrázek hráče; neznámé id (a „bez rámečku“) nedá nic, takže cizí hodnota z databáze nic nerozbije.
    // Obrázkový rámeček (art) má navíc frame-art: prsten z obrázku dvakrát větší než obrázek hráče (src/input.css)
    const frameClass = (id) => {
        const item = Look && typeof id === 'string' ? Look.find('frames', id) : null;
        return item && item.id !== 'zadny' ? ` frame${item.art ? ' frame-art' : ''} frame-${item.id}` : '';
    };

    // Krátký název rámečku pod dlaždici v okně výběru
    const shortName = (item) => SHORT[item.id] || item.title;

    // Možnosti výběru titulu: úroveň (výchozí), nic a získané odznaky (id → název); vybraný odznak je v nabídce vždy
    // ownTitles = vlastní tituly (Look.TITLES, např. Šampion sezóny), které hráč má: jdou před odznaky
    // levelLabel = úroveň, jak ji hráč vidí (s prestiží „★1 · úr. 7“, prestige.js levelText); bez něj „Úr. 100“
    const titleOptions = ({ level, levelTitle, earnedIds, current, badgeTitle, ownTitles = [], levelLabel = '' }) => {
        const own = ownTitles.map(item => item.id);
        const ids = [...earnedIds];
        if (current && current !== 'level' && current !== 'none' && !ids.includes(current) && !own.includes(current)) ids.push(current);
        return [
            { value: 'level', label: `${levelLabel || `Úr. ${level}`} · ${levelTitle}` },
            { value: 'none', label: 'Nic' },
            ...ownTitles.map(item => ({ value: item.id, label: item.title, own: true })),
            ...ids.map(id => ({ value: id, label: badgeTitle(id) || id, badge: true }))
        ];
    };

    // --- Rámeček: řádek s vybraným rámečkem a tlačítkem, celé okno výběru otevře ctx.openFrames (app.js, look-ramecky-okno-ui.js) ---
    const badgeTitle = (id) => (Core && Core.BADGE_BY_ID && Core.BADGE_BY_ID[id] ? Core.BADGE_BY_ID[id].title : id);
    const renderFrames = (ctx) => {
        const item = Look.find('frames', ctx.prefs.frame) || Look.FRAMES[0];
        const have = Look.FRAMES.filter(entry => entry.id !== 'zadny' && Look.isUnlocked(entry, ctx)).length;
        const player = { ...(ctx.profile || { avatar: '🦉', color: 'emerald' }), id: null, frame: item.id };
        return `<button type="button" data-frames-open aria-label="${escapeHtml(`Rámeček profilu: ${item.title}. Vybrat jiný, máš ${have}`)}" class="flex min-h-[3rem] short:min-h-[2.75rem] w-full items-center gap-2.5 text-left active:scale-[0.99]">
                <span class="flex h-12 w-12 shrink-0 items-center justify-center short:h-11">${ctx.avatarHtml ? ctx.avatarHtml(player, 'h-8 w-8 text-lg short:h-7 short:w-7') : ''}</span>
                <span class="min-w-0 flex-1"><span class="${HEADING} block leading-tight">Rámeček profilu</span><span data-frame-name class="wrap-anywhere block text-sm font-black leading-tight text-slate-800 dark:text-slate-100">${escapeHtml(item.title)}</span></span>
                <span class="flex shrink-0 items-center gap-1 rounded-xl btn-3d-light bg-slate-100 px-3 py-2 text-[13px] font-black text-slate-800 dark:bg-slate-700 dark:text-slate-100">Vybrat <i data-lucide="chevron-right" class="h-4 w-4"></i></span>
            </button>`;
    };
    // Okno výběru nahradí Nastavení, překreslovat ho pak není co (false)
    const clickFrames = (event, ctx) => {
        if (event.target.closest('[data-frames-open]') && ctx.openFrames) ctx.openFrames();
        return false;
    };

    // --- Titul u jména ---
    const earnedBadgeIds = (ctx) => {
        const ids = Object.keys(ctx.badges || {}).filter(id => Core && Core.BADGE_BY_ID && Core.BADGE_BY_ID[id]);
        return Core && Core.compactBadges ? Core.compactBadges(ids) : ids;
    };
    const renderTitle = (ctx) => {
        const ownTitles = (Look.TITLES || []).filter(item => Look.isUnlocked(item, ctx));
        const options = titleOptions({
            level: ctx.level, levelTitle: Core && Core.titleForLevel ? Core.titleForLevel(ctx.level) : '', earnedIds: earnedBadgeIds(ctx), current: ctx.prefs.title, badgeTitle, ownTitles,
            levelLabel: ctx.levelLabel || ''
        });
        const optionHtml = (option) => `<option value="${escapeHtml(option.value)}"${option.value === ctx.prefs.title ? ' selected' : ''}>${escapeHtml(option.label)}</option>`;
        // Popisek vlevo, výběr vedle (jeden řádek); první možnost ukazuje přesně to, co bude u jména
        return `<label class="flex items-center gap-2">
                <span class="${HEADING} shrink-0">Titul u jména</span>
                <select data-title-select aria-label="Titul u jména: co se zobrazí u tvého jména" class="min-h-[2.5rem] min-w-0 flex-1 rounded-xl border-2 border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-800 focus:border-brand-600 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
                    ${optionHtml(options[0])}${optionHtml(options[1])}
                    ${options.some(option => option.own) ? `<optgroup label="Tituly">${options.filter(option => option.own).map(optionHtml).join('')}</optgroup>` : ''}
                    ${options.some(option => option.badge) ? `<optgroup label="Získané odznaky">${options.filter(option => option.badge).map(optionHtml).join('')}</optgroup>` : ''}
                </select>
            </label>`;
    };
    const changeTitle = (event, ctx) => {
        const select = event.target.closest('[data-title-select]');
        if (!select) return false;
        Look.setPref('title', select.value, ctx);
        return true;
    };

    if (Look) {
        Look.register({ id: 'frames', tab: 'profile', title: 'Rámeček profilu', noTitle: true, order: 30, render: renderFrames, click: clickFrames, apply: () => {} });
        Look.register({ id: 'title', tab: 'profile', title: 'Titul u jména', noTitle: true, card: false, order: 40, render: renderTitle, click: () => false, change: changeTitle, apply: () => {} });
    }
    return { frameClass, shortName, titleOptions };
});
