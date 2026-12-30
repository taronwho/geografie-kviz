// Přehled dne: okno po dohrání všech her dne (přání uživatele 27. 12. 2026, docs/sovicka/145-prehled-dne.md). Řádek pro každou hru:
// jak ji hráč dnes zahrál a jak si vedl mezi ostatními hráči, nahoře počet stupňů vítězů, dole Obrázek ke sdílení (9 : 16, náhled,
// Sdílet a Uložit; kreslí share-card-den.js). Texty a řádky skládá prehled-dne.js, data dává app.js (ctx.sources), pořadí server
// (jen přihlášenému). Vstup do okna je na záložce Dnes, až když jsou dohrané všechny počítané hry (dnes-ui.js volá pill a row).
// Podmínky Čistého dne se tu nikde neprozrazují, v okně nejsou odpovědi ani jména jiných hráčů.
// app.js volá create(ctx), načítá se v index.html před app.js. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPrehledDneUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const TITLE = 'Přehled dne';
    const CARD_TITLE = 'Obrázek ke sdílení';
    const WAIT_MS = 7000; // déle se na pořadí jedné hry nečeká
    const FRESH_MS = 60000; // znovu otevřené okno se do minuty na server neptá

    // --- Vlastní výsledky z pohledů her (čistá část) ---
    // s = { quiz, vikend (pohledy { status, summary }), mystery ({ status, entry }), boss ({ used, defeated, percent }), midnight ({ best, of }),
    // daily ([{ correct }] v pořadí témat), chain ({ status, summary, states }), sorting ({ attempts }), vahy ({ title, dev }),
    // puzzle ({ moves, par }), hadejCo, hadejKde ({ won, points, limit }) }; hra bez dnešního výsledku chybí nebo je null
    const quizOwn = (view, bitsOf) => (view && view.status === 'done' && view.summary ? { correct: view.summary.correct, score: view.summary.score, bits: bitsOf(view.summary.bitmap, view.summary.answered) } : null);
    const resultsOf = (s, bitsOf = () => []) => {
        const out = {
            quiz: quizOwn(s.quiz, bitsOf), vikend: quizOwn(s.vikend, bitsOf),
            mystery: s.mystery && s.mystery.entry && ['solved', 'failed'].includes(s.mystery.status) ? { solved: s.mystery.status === 'solved', clues: s.mystery.entry.clues } : null,
            boss: s.boss && (s.boss.used || s.boss.defeated) ? { defeated: Boolean(s.boss.defeated), percent: s.boss.percent } : null,
            midnight: s.midnight && s.midnight.best ? s.midnight : null,
            daily: Array.isArray(s.daily) && s.daily.some(Boolean) ? { bits: s.daily.map(row => (row ? Boolean(row.correct) : null)) } : null,
            chain: s.chain && s.chain.status === 'done' && s.chain.summary ? { links: s.chain.summary.links, score: s.chain.summary.score, states: s.chain.states || null } : null,
            sorting: s.sorting || null, vahy: s.vahy || null, puzzle: s.puzzle || null, 'hadej-co': s.hadejCo || null, 'hadej-kde': s.hadejKde || null
        };
        return Object.fromEntries(Object.entries(out).filter(([, value]) => value));
    };
    // Odpověď serveru → srovnání pro prehled-dne.js: { rank, total } nebo { got, total, word }, null = nic
    const boardOf = {
        quiz: (d) => (d && d.me ? { rank: d.me.rank, total: d.total } : null),
        vikend: (d) => (d && d.me ? { rank: d.me.rank, total: d.total } : null),
        // Tajemná otázka: kdo uhodl, má místo (schéma 122), jinak kolik hráčů uhodlo
        mystery: (d) => (d && !d.hidden && d.players ? (d.rank ? { rank: d.rank, total: d.players } : { got: d.solved, total: d.players, word: 'uhodlo' }) : null),
        boss: (d) => (d && d.players ? { got: d.defeated, total: d.players, word: 'porazilo' } : null),
        chain: (d) => (d && d.me && d.me.rank ? { rank: d.me.rank, total: d.players } : null),
        mini: (d) => (d && d.me && d.me.rank ? { rank: d.me.rank, total: d.players } : null)
    };
    const MINI = ['sorting', 'puzzle', 'vahy', 'hadej-co', 'hadej-kde'];

    const create = (ctx) => {
        const P = root.MudrlantPrehledDne;
        const esc = ctx.escapeHtml;
        let cache = null; // { key (hráč|den), at, boards }
        let view = null; // co okno ukazuje: { key, day, model, boards, loading }
        let cardUrl = ''; // adresa náhledu (blob), při dalším obrázku se uvolní

        const ranked = () => Boolean(ctx.ranked());
        const collect = () => {
            const day = ctx.today();
            const raw = ctx.sources(day);
            return { day, results: resultsOf(raw, ctx.bitsOf), arts: Object.fromEntries(Object.entries(ctx.arts()).map(([id, name]) => [id, name ? `icons/topics/${name}.webp` : ''])), friday: raw.friday || '', week: raw.week || '' };
        };
        // Pořadí všech dohraných her najednou; hra, která neodpoví, zůstane bez pořadí
        const fetchBoards = async (made) => {
            const S = ctx.Social;
            const ask = {
                quiz: () => S.dailyQuizBoard(made.day, 1), vikend: () => (made.friday ? S.weekendQuizBoard(made.friday, 1) : null), mystery: () => S.mysteryStats(made.day),
                boss: () => S.bossWeekStats(made.week), chain: () => S.chainDayStats(made.day), ...Object.fromEntries(MINI.map(id => [id, () => S.minigameBoard(id, made.day)]))
            };
            const wait = (promise) => Promise.race([promise, new Promise(resolve => setTimeout(() => resolve(null), WAIT_MS))]);
            // Řetězovka dohraná na jiném zařízení tady výsledek nemá, doplní ho odpověď serveru
            const rows = await Promise.all([...new Set([...Object.keys(made.results), 'chain'])].filter(id => ask[id]).map(async (id) => {
                try {
                    const data = await wait(Promise.resolve(ask[id]()));
                    if (id === 'chain' && !made.results.chain && data && data.me) made.results.chain = { links: data.me.links, score: data.me.score, states: null };
                    return [id, (boardOf[id] || boardOf.mini)(data)];
                } catch (error) { return [id, null]; }
            }));
            return Object.fromEntries(rows.filter(([, cmp]) => cmp));
        };

        // Scéna hráčova Hnízda podle denní doby a jeho tvor: hlavička okna i obrázek ke sdílení
        const heroOf = () => {
            const Nest = root.MudrlantNest;
            let creature = null;
            let scene = '';
            let feet = 0.6;
            try {
                const made = root.CistyDen.creaturesOf(Nest, ctx.nestState());
                const first = made.creatures[0];
                const home = made.home || 'nest';
                const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Prague' }).format(new Date()));
                const tod = hour >= 7 && hour < 17 ? 'den' : (hour >= 17 && hour < 20) || (hour >= 5 && hour < 7) ? 'soumrak' : 'noc';
                scene = Nest.sceneArt(home, tod);
                const Domovy = root.MudrlantNestDomovyUi;
                if (first && first.phase >= 1) {
                    const look = first.color && first.color !== 'puvodni' ? `${first.species}~${first.color}` : first.species;
                    const kind = Nest.SPECIES[first.species] || {};
                    creature = { art: Nest.owlArt(look, first.phase), eyes: Nest.owlArt(look, first.phase, 'stastne'), scale: [1, 0.5, 0.62, 0.74, 0.87, 1][first.phase] || 1, sink: Array.isArray(kind.sink) ? Number(kind.sink[first.phase]) || 0 : 0 };
                }
                if (Domovy && Domovy.bedPx) {
                    feet = 0.6 + (Domovy.bedPx(home) * (creature ? creature.scale : 1) + Domovy.bedY(home)) / 1912;
                }
            } catch (error) { /* bez Hnízda jen Mudrlant */ }
            return { scene, creature, feet };
        };

        // --- Okno: nahoře scéna z hráčova Hnízda s jeho tvorem a Mudrlantem (jako na obrázku ke sdílení), pod ní list s řádky her ---
        const cmpHtml = (row) => {
            if (view.loading) return '<span class="prd-ceka" aria-hidden="true"></span><span class="sr-only">Načítám pořadí</span>';
            const cmp = row.cmp;
            const two = (top, bottom, strong) => `<span class="prd-misto-text"><span${strong === 'top' ? ' class="prd-silne"' : ''}>${top}</span> <span${strong === 'bottom' ? ' class="prd-silne"' : ''}>${bottom}</span></span>`;
            if (!cmp) return two('bez', 'pořadí');
            if (cmp.kind === 'solo') return two('zatím jediný', 'výsledek');
            if (cmp.kind === 'share') return two(esc(cmp.word), `<b>${cmp.got} z\u00a0${cmp.total}</b> hráčů`);
            return `<span class="prd-medaile" data-medaile="${row.medal}">${cmp.rank}.</span> ${two('místo', `z\u00a0${cmp.total}`, 'bottom')}`;
        };
        // Kresba výsledku pod názvem hry: čtverečky odpovědí, nápovědy, lišta, články řetězu (plátno domaluje paint)
        const visHtml = (vis) => {
            if (!vis) return '';
            const dots = (list) => list.map(mark => `<i data-bod="${mark}"></i>`).join('');
            if (vis.kind === 'cells') return `<span class="prd-kresba prd-body">${dots(vis.cells)}</span>`;
            if (vis.kind === 'clues') return `<span class="prd-kresba prd-body prd-napovedy">${dots(Array.from({ length: vis.n }, (_, i) => (i + 1 === vis.at ? (vis.won ? 'ok' : 'ko') : i + 1 < vis.at ? 'byla' : 'no')))}</span>`;
            if (vis.kind === 'links') return `<canvas class="prd-kresba prd-retez" width="264" height="42" data-clanky="${vis.cells.join(' ')}"></canvas>`;
            return `<span class="prd-kresba prd-lista" data-ton="${vis.tone}" data-dil="${vis.part}"><i></i></span>`;
        };
        const rowHtml = (row) => `
            <li data-prehled-row="${row.id}" data-misto="${row.medal && !view.loading ? row.medal : ''}" class="prd-radek">
                ${row.art ? `<img src="${row.art}" alt="" class="prd-obrazek">` : ''}
                <span class="prd-hra"><span class="prd-nazev">${esc(row.title)}</span>${visHtml(row.vis)}</span>
                <span class="sr-only" data-prehled-text>${esc(row.text)}</span>
                <span class="prd-vysledek" aria-hidden="true"><b>${esc(row.result)}</b>${row.sub ? `<span>${esc(row.sub)}</span>` : ''}</span>
                ${view.compare ? `<span class="prd-misto" data-prehled-misto="${row.cmp ? row.cmp.kind : ''}">${cmpHtml(row)}</span>` : ''}
            </li>`;
        const heroHtml = () => {
            const m = view.model;
            const h = view.hero || (view.hero = heroOf());
            const total = m.medals.reduce((sum, n) => sum + n, 0);
            // Vedle medailí stačí počet her, celý souhrn si přečte čtečka
            const count = m.summary.split(',')[0];
            const souhrn = (html) => `<span data-prehled-souhrn>${html}</span>`;
            const medals = total ? `<span class="prd-medaile-rada" aria-hidden="true">${m.medals.map((n, i) => (n ? `<span class="prd-medaile-kus"><span class="prd-medaile" data-medaile="${i + 1}">${i + 1}.</span>${n}×</span>` : '')).join('')}</span>` : '';
            return `
                    <div class="prd-scena">
                        ${h.scene ? `<img src="${h.scene}" alt="" class="prd-pozadi">` : ''}
                        <span class="prd-zavoj"></span>
                        ${h.creature ? `<span class="prd-tvor"><img src="${h.creature.art}" alt=""><img src="${h.creature.eyes}" alt=""></span>` : ''}
                        <img src="${ctx.ShareCard.owlSrc('oslava', ctx.robe())}" alt="" class="prd-mudrlant">
                        <div class="prd-hlava">
                            <span class="prd-souhrn"><span aria-hidden="true">Přehled dne${total ? ' · ' : ''}</span>${total ? souhrn(`${esc(count)}<span class="sr-only">${esc(m.summary.slice(count.length))}</span>`) : ''}</span>
                            <span data-prehled-nadpis${m.headline.length <= 13 ? ' data-kratky' : ''} class="prd-nadpis">${esc(m.headline)}</span>
                            ${total ? '' : `<span class="prd-souhrn">${souhrn(view.loading ? 'Načítám pořadí mezi hráči' : esc(m.summary))}</span>`}
                            ${medals}
                        </div>
                    </div>`;
        };
        const bodyHtml = () => {
            const m = view.model;
            return `
                <div data-prehled-dne="${m.day}" class="prd-prehled">${heroHtml()}
                    <div class="prd-list">
                        <ul class="prd-radky">${m.rows.map(rowHtml).join('')}</ul>
                        ${!view.compare && ctx.canLogin() ? '<button type="button" data-prehled-login class="prd-login">Po přihlášení tu uvidíš i své místo mezi hráči. <b>Přihlásit se</b></button>' : ''}
                        <button type="button" data-prehled-obrazek class="prd-tlacitko btn-3d bg-brand-700 text-white"><i data-lucide="image" class="h-5 w-5"></i> Obrázek ke sdílení</button>
                    </div>
                </div>`;
        };
        // Hodnoty, které nejdou zapsat do HTML (CSP): kde ve scéně stojí nohy, velikost tvora, plnost lišt, malované články řetězu
        const paint = (overlay) => {
            const el = overlay && overlay.querySelector ? overlay.querySelector('[data-prehled-dne]') : null;
            if (!el) return;
            const h = view.hero;
            el.style.setProperty('--her', String(Math.max(6, view.model.rows.length)));
            const scene = el.querySelector('.prd-scena');
            scene.style.setProperty('--nohy', String(h.feet));
            if (h.creature) { scene.style.setProperty('--tvor', String(h.creature.scale)); scene.style.setProperty('--usazeni', String(h.creature.sink)); }
            el.querySelectorAll('[data-dil]').forEach(bar => bar.style.setProperty('--dil', `${Math.round(Math.min(1, Number(bar.dataset.dil)) * 100)}%`));
            const chain = el.querySelector('canvas[data-clanky]');
            if (chain) ctx.ShareCard.paintChain(chain, chain.dataset.clanky.split(' '));
        };
        const openNow = (title, marker) => { const overlay = typeof document !== 'undefined' ? document.getElementById('dialog-overlay') : null; return overlay && overlay.dataset.title === title ? overlay.querySelector(marker) : null; };
        const showOverview = () => paint(ctx.showDialog(TITLE, bodyHtml(), {
            onClick: (event) => {
                if (event.target.closest('[data-prehled-obrazek]')) ctx.openChild(TITLE, () => showOverview(), () => showCard());
                else if (event.target.closest('[data-prehled-login]')) { ctx.closeDialog(); ctx.login(); }
            }
        }));
        const build = (made, boards) => P.overview({ day: made.day, results: made.results, boards, arts: made.arts });
        // Dnešní výsledky a (přihlášenému) dotaz na pořadí; okno nad nimi otevře open nebo openCard
        const begin = (show) => {
            const made = collect();
            const key = `${ctx.userId()}|${made.day}`;
            const compare = ranked();
            const known = cache && cache.key === key ? cache : null;
            const fresh = known && Date.now() - known.at < FRESH_MS;
            const now = { key, day: made.day, made, compare, loading: compare && !known, model: build(made, known ? known.boards : {}), wait: null };
            view = now;
            if (compare && !fresh) ask(now, known);
            show();
        };
        const ask = (now, known) => {
            const { made, key } = now;
            now.wait = fetchBoards(made).then(boards => {
                // Výpadek nesmaže pořadí, které už známe
                const merged = { ...(known ? known.boards : {}), ...boards };
                cache = { key, at: Object.keys(boards).length ? Date.now() : 0, boards: merged };
                now.loading = false;
                now.model = build(made, merged);
                if (view === now && openNow(TITLE, '[data-prehled-dne]')) showOverview();
            });
        };
        const open = () => begin(() => showOverview());
        // Sdílet obrázek přímo ze záložky Dnes (přání hráče 27. 12. 2026): rovnou náhled s tlačítky Uložit a Sdílet
        const openCard = () => begin(() => showCard());

        // --- Obrázek ke sdílení: náhled, Sdílet a Uložit ---
        const cardInput = (model) => ({ kind: 'den', view: model, ...heroOf(), robe: ctx.robe(), pose: 'oslava', url: ctx.appUrl(), appName: ctx.appName, day: model.day });
        const cardHtml = () => `
            <div data-prehled-karta class="prd-karta">
                <div class="prd-nahled" data-stav="ceka"><span class="prd-ceka prd-ceka-velke" aria-hidden="true"></span><p data-prehled-stav class="prd-nahled-text">Připravuji obrázek</p></div>
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" data-prehled-ulozit disabled class="prd-tlacitko btn-3d-light bg-white text-slate-800 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="download" class="h-5 w-5"></i> Uložit</button>
                    <button type="button" data-prehled-sdilet disabled class="prd-tlacitko btn-3d bg-brand-700 text-white"><i data-lucide="share-2" class="h-5 w-5"></i> Sdílet</button>
                </div>
                ${ctx.dialogBackButton('mt-2')}
            </div>`;
        const showCard = async () => {
            const now = view;
            if (!now) return;
            let input = null;
            let name = '';
            ctx.showDialog(CARD_TITLE, cardHtml(), {
                onClick: async (event) => {
                    if (!input) return;
                    const share = event.target.closest('[data-prehled-sdilet]');
                    if (!share && !event.target.closest('[data-prehled-ulozit]')) return;
                    if (share) await ctx.ShareCard.shareImage(input, { name, text: P.shareText(now.model, { appName: ctx.appName, url: ctx.appUrl() }), toast: ctx.toast }).then(ctx.shared);
                    else await ctx.ShareCard.saveImage(input, { name, toast: ctx.toast }).then(ctx.shared);
                }
            });
            const box = () => openNow(CARD_TITLE, '[data-prehled-karta]');
            const mine = box();
            if (now.wait) await now.wait.catch(() => {});
            input = cardInput(now.model);
            name = ctx.ShareCard.fileName('prehled-dne', now.day);
            let blob = null;
            try { blob = (await ctx.ShareCard.prepare(input, name).promise).blob; } catch (error) { blob = null; }
            const el = box();
            if (!el || el !== mine) return;
            const frame = el.querySelector('.prd-nahled');
            if (!blob) { frame.dataset.stav = 'chyba'; frame.querySelector('[data-prehled-stav]').textContent = 'Obrázek se nepodařilo vytvořit. Zkus to prosím znovu.'; input = null; return; }
            if (cardUrl) root.URL.revokeObjectURL(cardUrl);
            cardUrl = root.URL.createObjectURL(blob);
            const img = new root.Image();
            img.alt = `Přehled dne, ${now.model.date}: ${now.model.headline}, ${now.model.summary}`;
            img.width = 1080; img.height = 1920;
            img.src = cardUrl;
            frame.replaceChildren(img);
            frame.dataset.stav = 'hotovo';
            el.querySelectorAll('button[disabled]').forEach(button => { button.disabled = false; });
        };

        // --- Vstup na záložce Dnes: dvojice tlačítek v panelu Dnes máš všechno hotové a v panelu Čistý den, nebo sama pod zprávou od
        // sovy. Sdílet obrázek je hned vedle Přehledu dne (přání hráče 27. 12. 2026) ---
        const pill = () => `
                    <span class="prd-dvojice"><button type="button" data-action="prehled-dne" aria-haspopup="dialog" class="prd-vstup">Přehled dne</button><button type="button" data-action="prehled-obrazek" aria-haspopup="dialog" class="prd-vstup"><i data-lucide="share-2" class="h-4 w-4 shrink-0"></i>Sdílet obrázek</button></span>`;
        const row = () => `
                <div id="dnes-prehled" class="shrink-0">${pill()}
                </div>`;
        return { open, openCard, pill, row, actions: { 'prehled-dne': () => open(), 'prehled-obrazek': () => openCard() }, get view() { return view; } };
    };
    return { create, resultsOf, boardOf, TITLE, CARD_TITLE };
});
