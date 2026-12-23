// Liga Karetního duelu proti lidem (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.18 a 98.24): změna v okně výsledku, pruh v záložce
// Lidé, okno Liga duelu se sezónami a rámečky, záložka Duel v týdenním žebříčku a v Jak fungují ligy, liga a bilance v profilu hráče.
// - Rating počítá jen server (duel_rate ve schema.sql), hranice lig jsou z rating.js a měsíce z league-seasons.js.
// - Vidí ji jen účet, kterému server hru proti lidem otevřel (known() = účet zapsaný po odpovědi duel_home). Ostatním se nic nepřidá a
//   server se kvůli nim neptá. Starší databáze funkce nemá: Social vrátí null a liga se neukáže.
// - Od ligy výzev ji odlišuje erb na zelené kartě (.dliga-erb) a slovo Duel vedle slova Výzvy.
// - Skrytá úroveň karet se tu nikde neobjeví, server ji ani neposílá.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        root.MudrlantRating || (isNode ? require('./rating.js') : null),
        root.MudrlantLeagueSeasons || (isNode ? require('./league-seasons.js') : null)
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelLiga = api;
})(typeof self !== 'undefined' ? self : this, (Rating, Seasons) => {
    'use strict';
    const KEY = 'mudrlant.duelLiga'; // poslední odpověď serveru { v, u: účet, data, at }, ať je liga vidět hned a i bez připojení
    const TITLE = 'Liga duelu';
    const FRESH = 5 * 60 * 1000;
    const TURNS = 4; // kolik tahů musí odehrát každý (MIN_TURNS v duel-server.js)
    const WEEK_MAX = 3; // kolik her s jedním soupeřem se počítá za 7 dní (duel_rate)
    const TO = { bronz: 'Bronzu', stribro: 'Stříbra', zlato: 'Zlata', platina: 'Platiny', diamant: 'Diamantu', mistr: 'Mistra' };
    const FRAMES = ['stribro', 'zlato', 'platina', 'diamant', 'mistr'].map(league => ({ league, frame: `duel-${league}` }));
    const plural = (n, one, few, many) => `${n}\u00a0${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const whole = (value) => { const n = Math.floor(Number(value)); return Number.isFinite(n) ? n : 0; };
    const count = (value) => Math.max(0, whole(value));
    const isRating = (value) => value !== null && value !== undefined && Number.isFinite(Number(value));

    // --- Odpověď serveru (duel_league) ---
    const clean = (raw) => {
        const seasons = raw && typeof raw === 'object' ? Seasons.clean(raw) : null;
        return seasons ? { rating: Rating.cleanRating(raw.rating), her: count(raw.her), vyhry: count(raw.vyhry), prohry: count(raw.prohry), remizy: count(raw.remizy), ...seasons } : null;
    };
    const cached = (raw, uid) => (raw && typeof raw === 'object' && uid && raw.u === uid ? clean(raw.data) : null);
    // Vzájemná bilance (duel_balance): null = ještě jste spolu nehráli
    const cleanBalance = (raw) => { const b = raw && typeof raw === 'object' ? { wins: count(raw.win), losses: count(raw.loss), draws: count(raw.draw) } : null; return b && b.wins + b.losses + b.draws ? b : null; };
    const leftText = (rating) => { const p = Rating.leagueProgress(rating); return p.next ? `zbývá ${p.toNext}\u00a0do ${TO[p.next.id]}` : 'nejvyšší liga'; };
    const share = (rating) => Rating.leagueProgress(rating).percent / 100;

    // --- Erb a štítek ---
    const emblem = (league, cls = '') => `<span class="dliga-erb${cls ? ` ${cls}` : ''}" data-duel-emblem="${league}"><img src="icons/topics/liga-${league}.webp" alt="" draggable="false"></span>`;
    const chipHtml = (rating) => {
        const league = Rating.leagueFor(rating);
        return `<span class="league-fg-${league.id} inline-flex items-center gap-1 whitespace-nowrap text-xs font-black">${emblem(league.id, 'dliga-erb-s')}${league.name} · ${Rating.cleanRating(rating)}</span>`;
    };
    const barHtml = (part, more = '') => `<span class="dliga-bar" aria-hidden="true"${more}><i data-liga-bar="${part}"></i></span>`;
    // Šířka pruhů (přísné CSP nedovolí styl v HTML). from = odkud se pruh rozjede
    const mountBars = (root, { from = null, calm = true } = {}) => {
        if (!root) return;
        for (const bar of root.querySelectorAll('[data-liga-bar]')) {
            const set = (value) => bar.style.setProperty('--p', String(value));
            const to = Number(bar.dataset.ligaBar);
            if (calm || from === null) { set(to); continue; }
            set(from);
            bar.getBoundingClientRect();
            setTimeout(() => { if (bar.isConnected) { bar.classList.add('dliga-jede'); set(to); } }, 350);
        }
    };

    // --- Okno výsledku ---
    const NOT_COUNTED = {
        zrusena: 'Zrušená hra se do ligy nepočítá.',
        // Vzdaná a promeškaná hra má větu o odměně už v důvodu konce
        vzdana: `Do ligy se počítá jen hra, ve které oba odehrají aspoň ${TURNS}\u00a0tahy.`,
        kratka: `Odměna i liga jsou jen za hru, ve které oba odehrají aspoň ${TURNS}\u00a0tahy.`,
        limit: `Tahle hra se do ligy nepočítá. S\u00a0jedním soupeřem platí nejvýš ${WEEK_MAX}\u00a0hry za 7\u00a0dní.`,
        jina: 'Tahle hra se do ligy nepočítá.'
    };
    const LATE = 'Změna v\u00a0lize se ukáže, až se ozve server.';
    const LATE_BOTH = 'Odměna i\u00a0změna v\u00a0lize přijdou, až se ozve server.';
    // over = konec hry (duel-server.js overFor), liga = co k ní řekl server: undefined = zatím nic, null = do ligy nejde,
    // { zmena, rating, nad_limit }, owed = čeká se i na odměnu. Vrací { kind: zmena | postup | sestup | nic | ceka, … }
    const endView = (over, liga, owed = false) => {
        if (!over) return null;
        if (!over.pocita) return { kind: 'nic', text: over.vysledek === 'zrusena' ? NOT_COUNTED.zrusena : over.vysledek === 'loss' && ['concede', 'idle'].includes(over.proc) ? NOT_COUNTED.vzdana : NOT_COUNTED.kratka };
        if (liga === undefined) return { kind: 'ceka', text: owed ? LATE_BOTH : LATE };
        if (!liga || typeof liga !== 'object') return { kind: 'nic', text: NOT_COUNTED.jina };
        if (liga.nad_limit) return { kind: 'nic', text: NOT_COUNTED.limit };
        const after = Rating.cleanRating(liga.rating);
        const delta = whole(liga.zmena);
        const before = after - delta;
        const [was, now] = [Rating.leagueIndex(before), Rating.leagueIndex(after)];
        const kind = now > was ? 'postup' : now < was ? 'sestup' : 'zmena';
        return { kind, delta, before, after, league: Rating.LEAGUES[now], left: leftText(after), from: kind === 'postup' ? 0 : kind === 'sestup' ? 1 : share(before), to: share(after) };
    };
    const headOf = (v) => (v.kind === 'postup' ? `Postup do ${TO[v.league.id]}!` : v.kind === 'sestup' ? `Sestup do ${TO[v.league.id]}` : v.league.name);
    const endHtml = (over, liga, owed) => {
        const v = endView(over, liga, owed);
        if (!v) return '';
        if (v.text) return `<p class="dliga-end dliga-end-text" data-liga-konec="${v.kind}">${v.text}</p>`;
        return `<div class="dliga-end dliga-${v.kind}" data-liga-konec="${v.kind}">${emblem(v.league.id, 'dliga-erb-m')}
            <div class="dliga-end-body"><p><b>${headOf(v)}</b><strong data-liga-zmena="${v.delta}">${Rating.formatDelta(v.delta)}</strong></p>${barHtml(v.to)}<small>Liga duelu ${v.after}, ${v.left}</small></div></div>`;
    };
    const endSpeech = (over, liga, owed) => {
        const v = endView(over, liga, owed);
        if (!v) return '';
        return ` ${v.text || `Liga duelu: ${v.kind === 'zmena' ? '' : `${headOf(v).replace('!', '')}, `}${v.delta > 0 ? 'plus' : v.delta < 0 ? 'minus' : 'změna'} ${Math.abs(v.delta)}, ${v.left}.`}`;
    };
    // Okno výsledku je na obrazovce: pruh se rozjede ze starého stavu
    const mountEnd = (root, over, liga, { calm = false } = {}) => { const v = endView(over, liga); if (root && v && !v.text) mountBars(root, { from: v.from, calm }); };

    // --- Záložka Lidé v duelu: pruh s mou ligou, klepnutí otevře okno. me = { rating, her } z duel_home ---
    const stripHtml = (me) => {
        if (!me || !isRating(me.rating)) return '';
        const rating = Rating.cleanRating(me.rating);
        const league = Rating.leagueFor(rating);
        const note = count(me.her) ? leftText(rating) : 'rating mění hry proti lidem';
        return `<button type="button" class="dliga-strip" data-duel-act="liga" aria-label="Liga duelu: ${league.name}, rating ${rating}, ${note}">${emblem(league.id, 'dliga-erb-m')}
            <span class="dliga-strip-body"><span><b>Liga duelu</b><strong>${league.name} · ${rating}</strong></span>${barHtml(share(rating))}<small>${note}</small></span><i data-lucide="chevron-right"></i></button>`;
    };

    // --- Přepínač Výzvy a Duel (týdenní žebříček, Jak fungují ligy, Ligové sezóny) ---
    const TABS = [['vyzvy', 'Výzvy', 'icons/topics/vyzva.webp'], ['duel', 'Duel', 'icons/duel/dlazdice.webp']];
    const tabsHtml = (on) => `<div role="tablist" aria-label="Která liga" class="grid shrink-0 grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800" data-liga-tabs>${TABS.map(([id, name, art]) => `<button type="button" role="tab" aria-selected="${on === id}" data-liga-tab="${id}" class="flex min-h-[2.5rem] items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-black ${on === id ? 'bg-white text-slate-800 shadow-sm dark:bg-slate-600 dark:text-white' : 'text-slate-600 dark:text-slate-300'}"><img src="${art}" alt="" class="h-7 w-7 object-contain" draggable="false">${name}</button>`).join('')}</div>`;

    // --- Okno Liga duelu ---
    // h: { esc, frameAvatar(rámeček, třídy), frameTitle(rámeček) → název, nebo '' (rámečky ligy duelu aplikace nemá) }
    // Co dál v sezóně: nejvyšší rámeček, na který už vrchol měsíce stačí, a nejbližší další liga
    const goalOf = (data) => {
        const rank = Seasons.rank;
        const best = data.best ? data.best.league : null;
        const current = Seasons.currentSeason(data);
        const peak = current ? current.league : null;
        const sure = FRAMES.filter(x => rank(x.league) > rank(best) && rank(x.league) <= rank(peak)).pop() || null;
        const next = FRAMES.find(x => rank(x.league) > Math.max(rank(best), rank(peak))) || null;
        return { best, current, sure, next };
    };
    const goalText = (data, h) => {
        const g = goalOf(data);
        const month = Seasons.monthOfName(data.month);
        const named = (x) => h.frameTitle(x.frame);
        const sure = g.sure && named(g.sure) ? `Rámeček ${named(g.sure)} máš jistý, dostaneš ho 1.\u00a0${Seasons.monthOfName(Seasons.addMonths(data.month, 1))}.` : '';
        const next = g.next ? `Dosáhni ${TO[g.next.league]} do konce ${month}${named(g.next) ? ` a\u00a0získáš rámeček ${named(g.next)}` : ''}.` : 'Mistra můžeš obhajovat každý měsíc.';
        return [sure, next].filter(Boolean).join(' ');
    };
    const HEADING = 'mb-1 px-0.5 text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400';
    const games = (n) => plural(n, 'hra', 'hry', 'her');
    const windowHtml = ({ data, now = new Date(), selected = null }, h) => {
        const league = Rating.leagueFor(data.rating);
        const g = goalOf(data);
        const top = g.sure || g.next;
        const framed = Boolean(h.frameTitle(FRAMES[0].frame));
        const record = data.her ? [plural(data.vyhry, 'výhra', 'výhry', 'výher'), plural(data.remizy, 'remíza', 'remízy', 'remíz'), plural(data.prohry, 'prohra', 'prohry', 'proher')].join(' · ') : 'Zahraj první duel proti člověku';
        const past = Seasons.history(data);
        const played = past.some(x => x.season);
        const pick = selected ? Seasons.seasonOf(data, selected) : null;
        const tile = ({ month, season }) => `<li><button type="button" data-liga-mesic="${month}"${season ? '' : ' disabled'} aria-pressed="${selected === month}" aria-label="${Seasons.monthLabel(month)}: ${season ? Seasons.leagueName(season.league) : 'bez výsledku'}" class="flex w-full flex-col items-center gap-0.5 rounded-xl px-0.5 pb-1 pt-1.5 ${season ? 'bg-white shadow-sm active:scale-95 dark:bg-slate-800' : 'bg-slate-100 dark:bg-slate-800/50'} ${selected === month ? 'ring-2 ring-emerald-600' : ''}">${season ? emblem(season.league, 'dliga-erb-t') : '<span class="flex h-7 items-center text-sm font-black text-slate-400 dark:text-slate-500">–</span>'}<span class="text-[10px] font-bold leading-none ${season ? 'text-slate-600 dark:text-slate-300' : 'text-slate-500 dark:text-slate-400'}">${Seasons.monthShort(month)}</span></button></li>`;
        return `
            <div class="flex flex-col gap-3 short:gap-2" data-duel-liga>
                <section class="dliga-now">
                    <div class="flex items-center gap-3">${emblem(league.id, 'dliga-erb-l')}
                        <div class="min-w-0 flex-1">
                            <p class="text-xl font-black leading-tight" data-liga-rating>${league.name} · ${data.rating}</p>
                            ${barHtml(share(data.rating))}
                            <p class="mt-1 text-[12px] font-bold leading-snug">${leftText(data.rating)}</p>
                            <p class="text-[12px] font-semibold leading-snug" data-liga-bilance>${record}</p>
                        </div>
                    </div>
                    <div class="dliga-goal">${framed && top ? `<span class="flex h-11 w-11 shrink-0 items-center justify-center">${h.frameAvatar(top.frame, 'h-9 w-9 text-lg')}</span>` : ''}
                        <p class="min-w-0 flex-1 text-[12.5px] font-bold leading-snug"><b class="block font-black text-gold-300">Sezóna ${h.esc(Seasons.monthName(data.month))}, ${Seasons.leftText(Seasons.daysLeft(now))}${g.current ? `, zatím ${Seasons.leagueName(g.current.league)}` : ''}</b><span data-liga-cil>${h.esc(goalText(data, h))}</span></p>
                    </div>
                </section>
                ${framed ? `<section><h3 class="${HEADING}">Rámečky za vrchol sezóny</h3>
                    <ul class="grid grid-cols-5 gap-1">${FRAMES.map(x => { const earned = Seasons.rank(g.best) >= Seasons.rank(x.league); return `<li data-liga-ramecek="${x.league}"${earned ? ' data-earned' : ''} title="${h.esc(h.frameTitle(x.frame))}" class="flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 pb-1 pt-1.5 shadow-sm ${earned ? 'bg-gold-50 ring-2 ring-gold-400 dark:bg-slate-800' : 'bg-white dark:bg-slate-800'}"><span class="flex h-11 w-11 items-center justify-center short:h-10 short:w-10 ${earned ? '' : 'opacity-50 grayscale'}">${h.frameAvatar(x.frame, 'h-9 w-9 text-lg')}</span><span class="text-[11px] font-black leading-tight text-slate-800 dark:text-slate-100">${Seasons.leagueName(x.league)}</span><span class="flex items-center gap-0.5 text-[10px] font-bold leading-tight short:sr-only ${earned ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}"><i data-lucide="${earned ? 'check' : 'lock'}" class="h-3 w-3"></i>${earned ? 'Máš' : 'Zamčeno'}</span></li>`; }).join('')}</ul></section>` : ''}
                <section><h3 class="${HEADING}">Minulé sezóny</h3><ol class="grid grid-cols-6 gap-1">${past.map(tile).join('')}</ol>
                    <p class="mt-1.5 px-0.5 text-[12px] font-semibold leading-snug text-slate-600 dark:text-slate-300" data-liga-detail>${pick ? `<b class="font-black capitalize">${Seasons.monthLabel(selected)}</b>: ${Seasons.leagueName(pick.league)}, nejvýš ${pick.peak}, ${games(pick.games)}` : played ? 'Klepni na sezónu a\u00a0uvidíš její výsledek.' : 'Přibudou tu, až skončí měsíc, ve kterém zahraješ proti člověku.'}</p></section>
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" data-liga-tyden class="flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl btn-3d bg-brand-700 px-2 text-[13px] font-black text-white"><i data-lucide="trophy" class="h-4 w-4"></i>Žebříček</button>
                    <button type="button" data-liga-jak class="flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-2xl btn-3d-light bg-white px-2 text-[13px] font-black text-slate-800 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="info" class="h-4 w-4"></i>Jak to funguje</button>
                </div>
            </div>`;
    };
    const messageHtml = (text) => `<p class="py-4 text-center text-sm font-semibold text-slate-600 dark:text-slate-300">${text}</p>`;

    // --- Jak fungují ligy, záložka Duel: pravidla, která jsou jiná než u výzev. framed = aplikace má rámečky ligy duelu ---
    const helpPoints = (framed) => [
        ['Liga duelu', 'má vlastní rating. Začíná na 1000 a\u00a0mění ho jen hry proti lidem.'],
        ['Výhra', 'rating zvedá, prohra snižuje. Vzdání a\u00a0odchod jsou prohra.'],
        ['Počítá se', `hra, kde má každý aspoň ${TURNS}\u00a0tahy. S\u00a0jedním soupeřem nejvýš ${WEEK_MAX}\u00a0za 7\u00a0dní.`],
        ['Sezóna', `trvá měsíc a\u00a0platí v\u00a0ní nejvyšší liga.${framed ? ' Za Stříbro a\u00a0výš je rámeček.' : ''}`],
        ['Týdenní žebříček', 'se v\u00a0pondělí počítá znovu.']
    ];

    // --- Profil hráče ---
    const LABEL = 'text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400';
    // Vedle sebe dvě ligy se jménem hry. challenge = hotový štítek ligy výzev, nebo ''
    const profileChips = (challenge, duel) => `${challenge ? `<span class="inline-flex items-center gap-1.5"><span class="${LABEL}">Výzvy</span>${challenge}</span>` : ''}<span class="inline-flex items-center gap-1.5" data-duel-chip><span class="${LABEL}">Duel</span>${chipHtml(duel.rating)}</span>`;
    // Záložka Já: řádek pod ligou výzev, klepnutí otevře okno
    const jaHtml = (data) => { const league = Rating.leagueFor(data.rating); return `<button type="button" data-ja="duel-liga" class="-mb-2 flex min-h-[2.25rem] max-w-full items-center gap-1.5 text-left text-[12px] font-bold text-slate-600 dark:text-slate-300">${emblem(league.id, 'dliga-erb-s')}<span class="wrap-anywhere">Duel ${league.name} · ${data.rating}</span><i data-lucide="chevron-right" class="h-3.5 w-3.5 shrink-0"></i></button>`; };
    // Tlačítko do okna Liga duelu z žebříčku a z nápovědy. css = vzhled tlačítka v aplikaci
    const linkHtml = (css) => `<button type="button" data-liga-okno class="${css} !py-2 text-sm">${emblem('zlato', 'dliga-erb-s')}Moje liga duelu</button>`;

    // --- Ovladač ---
    // ctx (app.js): { uid(), known() = účet, kterému server hru proti lidem otevřel, read(klíč), write(klíč, hodnota), api: { duelLeague(id),
    //   duelBalance(id) }, showDialog(název, html, { onClick }), go(název okna, znovu, otevřít) = otevřít jiné okno s cestou zpět, board() a help() = okna
    //   se záložkou Duel, title() = název otevřeného okna, backButton() → HTML, helpers = h pro windowHtml, changed() = překreslit Soupeře a Já }
    const create = (ctx) => {
        let state = { uid: '', data: null, at: 0 };
        let asking = null;
        let opened = ''; // účet, kterému hru proti lidem otevřela poslední odpověď serveru
        const allowed = () => { const uid = ctx.uid(); return Boolean(uid) && (ctx.known() === uid || opened === uid); };
        const mine = () => {
            const uid = ctx.uid();
            if (state.uid !== uid) { state = { uid, data: cached(ctx.read(KEY), uid), at: 0 }; asking = null; }
            return allowed() ? state.data : null;
        };
        const keep = (data) => { state.data = data; ctx.write(KEY, { v: 1, u: state.uid, data, at: Date.now() }); };
        // Čerstvá liga ze serveru, nejvýš jednou za 5 minut. Vrací false, když se nepovedla
        const refresh = (force = false) => {
            mine();
            if (!allowed() || (!force && state.at && Date.now() - state.at < FRESH)) return Promise.resolve(true);
            if (asking) return asking;
            const { uid } = state;
            const job = ctx.api.duelLeague().then(raw => {
                if (state.uid !== uid || ctx.uid() !== uid) return true;
                const data = clean(raw);
                if (!data) return false;
                state.at = Date.now();
                keep(data);
                ctx.changed();
                return true;
            }).catch(() => false).finally(() => { if (asking === job) asking = null; });
            asking = job;
            return job;
        };
        // Odpověď duel_home: rating a počet her z ní platí hned, zbytek (sezóny) se dočte
        const note = (home) => {
            opened = home && home.pristup === true ? ctx.uid() : '';
            const me = opened ? home.ja : null;
            // Databáze před schématem s ligou rating neposílá
            if (!me || !isRating(me.rating) || (me.id && me.id !== opened)) return;
            const data = mine();
            if (data && data.her === count(me.her) && data.rating === Rating.cleanRating(me.rating)) return;
            if (data) keep({ ...data, her: count(me.her), rating: Rating.cleanRating(me.rating) });
            refresh(true);
        };

        let month = null;
        const open = async () => {
            if (!allowed()) return;
            const draw = (failed = false) => {
                const data = mine();
                if (month && !(data && Seasons.seasonOf(data, month))) month = null;
                const body = data ? windowHtml({ data, now: new Date(), selected: month }, ctx.helpers) : messageHtml(failed ? 'Liga se nenačetla. Zkontroluj připojení.' : 'Načítá se liga duelu');
                const overlay = ctx.showDialog(TITLE, `${body}${ctx.backButton()}`, { onClick });
                mountBars(overlay);
            };
            const onClick = (event) => {
                const tile = event.target.closest('[data-liga-mesic]');
                if (tile && !tile.disabled) { month = month === tile.dataset.ligaMesic ? null : tile.dataset.ligaMesic; draw(); return; }
                if (event.target.closest('[data-liga-tyden]')) ctx.go('Týdenní žebříček', open, ctx.board);
                else if (event.target.closest('[data-liga-jak]')) ctx.go('Jak fungují ligy', open, ctx.help);
            };
            draw();
            const before = JSON.stringify(mine());
            const ok = await refresh();
            if (ctx.title() === TITLE && (JSON.stringify(mine()) !== before || !mine())) draw(!ok);
        };

        // Liga a vzájemná bilance cizího hráče: { rating, her, balance }, nebo null (nemá odehranou hru, já nemám přístup, starší databáze)
        const player = async (id) => {
            if (!allowed() || !id) return null;
            const other = id !== ctx.uid();
            const [league, balance] = await Promise.all([ctx.api.duelLeague(id).catch(() => null), other ? ctx.api.duelBalance(id).catch(() => null) : null]);
            const data = clean(league);
            return data && data.her ? { rating: data.rating, her: data.her, balance: cleanBalance(balance) } : null;
        };
        const tileText = () => { const data = mine(); return data && data.her ? `Liga ${Rating.leagueFor(data.rating).name} · ${data.rating}` : ''; };
        return {
            allowed, mine, refresh, tileText, note, open, player,
            tabs: (on) => (allowed() ? tabsHtml(on) : ''),
            // Napojení pro duel (duel-lide-ui.js a duel-lide-hra-ui.js): pruh v záložce Lidé a okno výsledku
            people: { strip: stripHtml, mountStrip: (root) => mountBars(root), open, endHtml, endSpeech, mountEnd }
        };
    };

    return { KEY, TITLE, TO, FRAMES, TURNS, WEEK_MAX, NOT_COUNTED, LATE, LATE_BOTH, clean, cached, cleanBalance, leftText, emblem, chipHtml, endView, endHtml, endSpeech, mountEnd, stripHtml, tabsHtml, goalOf, goalText, windowHtml, helpPoints, profileChips, jaHtml, linkHtml, create };
});
