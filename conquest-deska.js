// Dobývání, obrazovka hry pro conquest.js (create(ctx)): horní lišta, mapa, řádek „co teď“, pořadí a poslední události. Čisté HTML bez DOMu,
// vše se vejde na displej bez posouvání (na 360×640 i s osmi hráči). Obnovuje conquest-ui.js, stavbu listů a oken má conquest.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantConquestDeska = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Krátká jména do úzkého pořadí (čtyři a víc hráčů ve dvou sloupcích): celé jméno do NAME_FITS znaků, jinak první slovo. Tituly
    // (Prof., Dr.) a slova do tří písmen samy nestačí. Dva stejní dostanou i první písmeno dalšího slova („Jana N.“), jinak celé jméno.
    const NAME_FITS = 10;
    const shortNames = (players) => {
        const full = (player) => String((player && player.display_name) || 'Hráč').trim().replace(/\s+/g, ' ');
        const pick = (name) => {
            if (name.length <= NAME_FITS) return name;
            const words = name.split(' ');
            const start = /\.$/.test(words[0]) && words.length > 1 ? 1 : 0;
            return words[start].length > 3 ? words[start] : words.slice(start, start + 2).join(' ');
        };
        const names = players.map(player => ({ id: player.id, full: full(player), short: pick(full(player)) }));
        const same = (a, b) => a.toLocaleLowerCase('cs') === b.toLocaleLowerCase('cs');
        const withLetter = (entry) => {
            const rest = entry.full.slice(entry.full.indexOf(entry.short) + entry.short.length).trim();
            return rest ? `${entry.short} ${rest[0]}.` : entry.full;
        };
        return new Map(names.map(entry => {
            const twins = names.filter(other => other !== entry && (same(other.short, entry.short) || same(other.full.slice(0, entry.short.length + 1), `${entry.short} `)));
            if (!twins.length) return [entry.id, entry.short];
            const longer = withLetter(entry);
            return [entry.id, twins.some(other => same(withLetter(other), longer)) ? entry.full : longer];
        }));
    };

    // ctx: funkce a obrázky z conquest.js
    const create = (ctx) => {
        const { esc, mapSvg, mapTitle, roundsInfo, roundsText, periodLine, timeLeft, parseTime, servedNow, siegeChipsHtml, devBarHtml, budgetTitle, budgetInnerHtml, botFaceHtml, botBadgeHtml, pennantSvg,
            pointsWord, territoriesWord, regionsWord, feedItems, agoLabel, outOfGame } = ctx;

        const ROUND_BUTTON = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl btn-3d-light bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-200';
        const clockLine = (view, now) => {
            const end = parseTime(view.state.ends_at);
            return view.finished ? 'Hra skončila' : end ? `zbývá ${timeLeft(end - servedNow(view, now))}` : '';
        };
        // Kolo pod názvem mapy v kartuši (v posledním kole zvýrazněné); conquest-ui.js updateClock ho obnovuje
        const roundsHtml = (state) => {
            const info = roundsInfo(state);
            return `<span data-cq-rounds class="cq-rounds${info && info.last ? ' cq-rounds-last' : ''}${info ? '' : ' hidden'} max-w-full wrap-anywhere">${esc(roundsText(state))}</span>`;
        };
        // Lišta (zpět, kartuše s mapou a kolem, tahy, kronika), mapa (tvar podle mapy nastaví conquest-ui.js), řádek co teď, pořadí a kronika;
        // spodní list (území, otázka, výsledek) přes spodek obrazovky. Pod mapou má přednost řádek co teď a celé pořadí, vysoká mapa (Amerika)
        // se kvůli nim zmenší. Kronika vezme, co zbude, a ukáže jen celé řádky (conquest-ui.js fitRecent).
        const gameScreenHtml = (view, { now = Date.now(), dev = false } = {}) => {
            const game = view.state;
            const budget = view.budget;
            return `<div id="conquest-game" data-game="${esc(game.id)}" class="cq-screen relative flex h-full min-h-0 flex-col gap-1.5 overflow-hidden p-2">
            <div class="flex shrink-0 items-center gap-1.5">
                <button type="button" data-cq="hub" class="${ROUND_BUTTON}" aria-label="Zpět na Moje hry"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                <div class="flex min-w-0 flex-1 justify-center">
                    <div class="cq-cartouche-art aspect-[29/10] h-[3.375rem] max-w-full px-[13%] flex min-w-0 flex-col items-center justify-center text-center">
                        <h1 class="cq-cartouche-title max-w-full wrap-anywhere">${esc(mapTitle(game.map))}</h1>
                        ${view.finished ? '<span class="cq-rounds">hra skončila</span>' : roundsHtml(game)}
                    </div>
                </div>
                ${budget ? `<button type="button" data-cq="items" data-cq-budget class="relative flex h-11 min-w-[3.25rem] shrink-0 flex-wrap content-center items-center justify-center gap-x-1 rounded-xl btn-3d-light bg-white px-1.5 text-[15px] font-black leading-none text-slate-800 dark:bg-slate-800 dark:text-slate-100" title="${esc(budgetTitle(budget))}">${budgetInnerHtml(budget)}</button>` : ''}
                <button type="button" data-cq="feed" class="${ROUND_BUTTON}" aria-label="Kronika tažení"><i data-lucide="scroll-text" class="h-5 w-5"></i></button>
            </div>
            <div data-cq-wrap class="cq-map-wrap relative min-h-0 w-full shrink overflow-hidden rounded-2xl">
                <div data-cq-map class="cq-paper cq-map absolute inset-0 touch-none select-none">${mapSvg(view.data, view)}</div>
                <div class="cq-vignette pointer-events-none absolute inset-0 rounded-2xl"></div>
                <button type="button" data-cq="zoom-reset" class="absolute right-1.5 top-1.5 hidden h-11 w-11 items-center justify-center rounded-xl bg-white/90 text-slate-700 shadow ring-1 ring-black/10 dark:bg-slate-800/90 dark:text-slate-200" aria-label="Celá mapa"><i data-lucide="expand" class="h-4 w-4"></i></button>
                <button type="button" data-zvuk-hry class="absolute left-1.5 top-1.5 z-[5] flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 text-slate-700 shadow ring-1 ring-black/10 dark:bg-slate-800/90 dark:text-slate-200"></button>
                <div data-cq-banner class="pointer-events-none absolute inset-x-0 top-2 flex justify-center px-2"></div>
                <div data-cq-revive class="pointer-events-none absolute inset-x-0 top-1.5 z-10 flex justify-center px-1.5"></div>
                <div data-cq-chips class="pointer-events-none absolute bottom-1.5 left-1.5 right-1.5 flex flex-col items-start gap-1">${view.sieges.size ? siegeChipsHtml(view, { offset: view.offset || 0, now }) : ''}</div>
            </div>
            <div data-cq-round class="pointer-events-none absolute inset-0 z-30 hidden"></div>
            <div data-cq-panel class="flex flex-[1_0_auto] flex-col gap-1.5">
                <div data-cq-now class="shrink-0">${nowHtml(view)}</div>
                <section data-cq-players class="cq-ledger flex shrink-0 flex-col rounded-2xl px-2 pb-1.5 pt-1" aria-label="Pořadí">${playersStripHtml(view, { now })}</section>
                <button type="button" data-cq="feed" data-cq-recent class="cq-ledger flex min-h-0 flex-[1_1_0px] flex-col overflow-hidden rounded-2xl px-2 pb-1 pt-1 text-left">${recentHtml(view, { now })}</button>
                ${dev && !view.finished ? devBarHtml({ kind: 'game' }) : ''}
            </div>
            <div data-cq-sheet class="absolute inset-x-0 bottom-0 z-20"></div>
        </div>`;
        };

        // Řádek pod mapou: co má hráč teď udělat (hraje, má dohráno, je mimo hru, hra skončila) a tlačítko, které k tomu patří
        const nowState = (view) => {
            if (view.finished) return { id: 'konec', icon: 'trophy', text: 'Hra skončila. Podívej se, kolik má kdo bodů.' };
            if (!view.me || !view.budget) return null;
            if (outOfGame(view)) return { id: 'mimo', icon: 'eye', text: 'Nezbylo ti žádné území. Hru teď sleduješ.' };
            // Rychlá hra (schéma 129): další kolo začne samo; kdo se zbylých tahů vzdal, jen čeká
            const round = view.state.round;
            const auto = Boolean(round && round.auto && !round.last);
            if (auto && round.next_at) return { id: 'cekej', icon: 'hourglass', text: 'Všichni dohráli. Za chvíli začne další kolo.' };
            if (auto && view.budget.left > 0 && (round.ready || []).includes(view.me.id)) return { id: 'cekej', icon: 'hourglass', text: 'Čekáš na další kolo. Zbylé tahy můžeš ještě zahrát.' };
            if (view.budget.left > 0) return { id: 'hraj', icon: 'swords', text: 'Klepni na sousední území a zaútoč, nebo opevni svoje.' };
            const info = roundsInfo(view.state);
            return { id: 'cekej', icon: 'hourglass', text: auto ? 'Tahy máš dohrané. Další kolo začne samo, až dohrají i ostatní.' : info && info.last ? 'Tahy máš dohrané. Hra skončí, až dohrají i ostatní.' : 'Tahy máš dohrané. Další dostaneš v novém kole.' };
        };
        const nowHtml = (view) => {
            const state = nowState(view);
            if (!state) return '';
            const button = state.id === 'konec' ? ['results', 'trophy', 'Výsledky'] : view.state.items ? ['items', 'package', 'Pomůcky'] : null;
            return `<div data-cq-now-state="${state.id}" class="cq-now cq-now-${state.id} flex min-h-[2.75rem] items-center gap-2 rounded-2xl pl-2.5 pr-1"><i data-lucide="${state.icon}" class="h-5 w-5 shrink-0"></i>
                <p class="min-w-0 flex-1 text-[13px] font-bold leading-[1.2]">${esc(state.text)}</p>
                ${button ? `<button type="button" data-cq="${button[0]}" class="cq-now-button flex min-h-[2.75rem] shrink-0 items-center gap-1 px-2 text-[13px] font-black"><i data-lucide="${button[1]}" class="h-4 w-4"></i>${button[2]}</button>` : ''}</div>`;
        };

        // Tahy hráče v tomto kole (schéma 27: state.budgets) jako „⚔ 3/5“; kdo je dohrál, má je zašedlé
        const movesChip = (view, player) => {
            const budget = view.running && view.state.budgets ? view.state.budgets[player.id] : null;
            if (!budget || !Number.isFinite(budget.total)) return '';
            const left = Math.max(0, budget.left);
            // Tah navíc (blok 30): zlaté „+1“ v rohu, vidí ho všichni
            const extra = budget.extra ? '<span class="cq-plus-badge absolute -right-2 -top-1.5 rounded-full px-[3px] text-[11px] font-black leading-[1.2]" aria-hidden="true">+1</span>' : '';
            return `<span class="cq-moves${left ? '' : ' cq-moves-done'}${extra ? ' relative' : ''} flex shrink-0 items-center gap-0.5 rounded-full px-1.5 text-[11.5px] font-black tabular-nums" title="Tahy v tomto kole: zbývá ${left} z ${budget.total}${extra ? ' (včetně tahu navíc)' : ''}" aria-label="tahy ${left} z ${budget.total}${extra ? ', včetně tahu navíc' : ''}"${extra ? ' data-cq-moves-extra' : ''}><i data-lucide="swords" class="h-3 w-3"></i>${left}/${budget.total}${extra}</span>`;
        };
        // Pořadí: místo (medaile pro první tři), praporec, jméno, tahy, kolik území a regionů drží, podíl na mapě v barvě hráče a body.
        // Do tří hráčů po řádcích s celým jménem, víc hráčů ve dvou sloupcích s krátkým jménem (vejde se i osm na nejmenší displej).
        // Bot má jen malý štítek s ikonou v barvě obtížnosti (celý název obtížnosti je v lobby)
        const playersStripHtml = (view, { now = Date.now() } = {}) => {
            const total = view.data.t.length || 1;
            const compact = view.ranking.length > 3;
            const short = compact ? shortNames(view.ranking) : null;
            const rows = view.ranking.map(player => {
                const count = view.territoriesOf(player.id).length;
                const regions = view.regionsOf(player.id).length;
                const share = Math.round(count / total * 1000) / 10;
                const full = player.me ? 'Ty' : player.display_name || 'Hráč';
                const medal = `<span class="cq-medal cq-medal-${player.place <= 3 ? player.place : 'x'} flex ${compact ? 'h-5 w-5 text-[11px]' : 'h-6 w-6 text-[12px]'} shrink-0 items-center justify-center rounded-full font-black" aria-hidden="true">${player.place}</span>`;
                const bar = `<span class="cq-bar mt-0.5 block h-1 overflow-hidden rounded-full" aria-hidden="true"><svg viewBox="0 0 100 1" preserveAspectRatio="none" class="block h-full w-full"><rect width="${count ? Math.max(2, share) : 0}" height="1" fill="${player.color.hex}"/></svg></span>`;
                const label = `${player.place}. ${full}: ${pointsWord(player.score)}, ${territoriesWord(count)}${regions ? `, ${regionsWord(regions)}` : ''}`;
                const face = player.bot ? botFaceHtml(player, compact ? 'h-5 w-5' : 'h-6 w-[1.6rem]') : pennantSvg(player.flag_color, player.emblem, compact ? 'h-4 w-5 shrink-0' : 'h-5 w-[1.6rem] shrink-0');
                const chip = movesChip(view, player);
                if (compact) {
                    return `<li class="cq-rank-row${player.me ? ' cq-rank-me' : ''} flex min-w-0 items-center gap-1 rounded-lg px-1 py-0.5" aria-label="${esc(label)}">${medal}${face}
                    <span class="min-w-0 flex-1"><span class="block wrap-anywhere text-[12.5px] font-bold leading-[1.2] text-slate-800 dark:text-slate-100">${esc(player.me ? 'Ty' : short.get(player.id) || full)}</span>${chip || player.bot ? `<span class="flex items-center gap-1 leading-[1.2]">${chip}${botBadgeHtml(player.bot, { short: true })}</span>` : ''}${bar}</span>
                    <b class="shrink-0 pl-0.5 text-[16px] font-black leading-none tabular-nums text-slate-900 dark:text-white">${player.score}</b></li>`;
                }
                const detail = `${territoriesWord(count)}${regions ? ` · ${regionsWord(regions)}` : ''}`;
                return `<li class="cq-rank-row${player.me ? ' cq-rank-me' : ''} flex min-w-0 items-center gap-2 rounded-xl px-1.5 py-1 short:py-0.5" aria-label="${esc(label)}">${medal}${face}
                <span class="min-w-0 flex-1"><span class="flex items-center gap-1.5"><span class="min-w-0 wrap-anywhere text-[13.5px] font-black leading-tight text-slate-800 dark:text-slate-100">${esc(full)}</span>${botBadgeHtml(player.bot, { short: true })}<span class="min-w-0 flex-1 wrap-anywhere text-[11px] font-semibold text-slate-500 dark:text-slate-400">${esc(detail)}</span>${chip}</span>${bar}</span>
                <b class="min-w-[1.75rem] shrink-0 text-right text-[18px] font-black leading-none tabular-nums text-slate-900 dark:text-white">${player.score}</b></li>`;
            }).join('');
            return `<div class="flex items-baseline justify-between gap-2"><h2 class="cq-ledger-title shrink-0">Pořadí a body</h2><span class="flex min-w-0 flex-wrap items-baseline justify-end gap-x-2 text-[11px] font-bold leading-tight text-amber-900/80 dark:text-gold-200/85"><span data-cq-next>${esc(periodLine(view, now))}</span>${view.finished ? '' : `<span data-cq-clock class="font-semibold opacity-90">${esc(clockLine(view, now))}</span>`}</span></div>
            <ol class="mt-0.5 ${compact ? 'grid grid-cols-2 gap-x-1.5 gap-y-0.5' : 'flex flex-col gap-0.5'}">${rows}</ol>`;
        };
        // Poslední události pod pořadím (klepnutí otevře celou kroniku); karta vyplní zbytek obrazovky, vidět jsou jen celé řádky.
        // Na nízkém displeji (short:) je každá událost na jednom řádku (co · kde vlevo, kdo a kdy vpravo)
        const recentHtml = (view, { now = Date.now() } = {}) => {
            const items = feedItems(view.state.moves || [], view).slice(0, 8);
            const short = shortNames(view.ranking);
            const head = `<span class="flex w-full shrink-0 items-baseline justify-between gap-2"><span class="cq-ledger-title">Kronika tažení</span>${items.length ? '<span class="flex items-center gap-0.5 text-[11px] font-bold text-amber-900/75 dark:text-gold-200/80">Celá kronika<i data-lucide="chevron-right" class="h-3.5 w-3.5"></i></span>' : ''}</span>`;
            if (!items.length) return `${head}<span class="flex min-h-0 flex-1 items-center justify-center px-2 text-center text-[12px] font-semibold text-slate-500 dark:text-slate-400">Zatím se nic nestalo. Každé dobytí, opevnění i odražený útok uvidíš tady.</span>`;
            // Dva řádky: území a co se stalo vlevo, vpravo kdo (jméno, za ním praporec, praporce pod sebou v jednom sloupci) a kdy
            const rows = items.map(item => `<span class="cq-feed-row flex min-w-0 shrink-0 items-center gap-2 py-1 short:py-[3px]">
                <span class="cq-tone cq-tone-${item.tone} flex h-6 w-6 shrink-0 items-center justify-center rounded-full short:h-5 short:w-5"><i data-lucide="${item.icon}" class="h-3.5 w-3.5"></i></span>
                <span class="min-w-0 flex-1 leading-tight short:flex short:items-baseline short:gap-1"><b class="block wrap-anywhere text-[12.5px] font-black text-slate-900 short:max-w-[70%] short:shrink-0 dark:text-white">${esc(item.title)}</b><span class="block wrap-anywhere text-[11.5px] font-semibold text-slate-600 short:min-w-0 short:flex-1 dark:text-slate-300">${esc(item.text)}</span></span>
                <span class="flex min-w-0 max-w-[45%] shrink-0 flex-col items-end leading-tight short:flex-row short:items-center short:gap-1.5">${item.actor ? `<span class="flex min-w-0 max-w-full items-center gap-1 text-[11.5px] font-bold text-slate-700 dark:text-slate-200"><span class="min-w-0 wrap-anywhere">${esc(item.actor.me ? 'ty' : short.get(item.actor.id) || item.actor.display_name || 'Hráč')}</span>${pennantSvg(item.actor.flag_color, item.actor.emblem, 'h-3 w-4')}</span>` : ''}
                    <span class="text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">${esc(agoLabel(item.at, servedNow(view, now)))}</span></span></span>`).join('');
            return `${head}<span class="cq-feed-list flex min-h-0 w-full flex-1 flex-col overflow-hidden">${rows}</span>`;
        };
        return { gameScreenHtml, roundsHtml, playersStripHtml, recentHtml, nowHtml, nowState, clockLine };
    };

    // Kolik řádků kroniky se vejde celých: heights = výšky řádků, room = volná výška
    const rowsFit = (heights, room) => { let used = 0, count = 0; for (const height of heights) { used += height; if (used > room + 0.5) break; count += 1; } return count; };

    return { create, shortNames, rowsFit, NAME_FITS };
});
