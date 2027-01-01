// Hádej, kde jsem (logika hadej-kde.js): obrazovky úvod, hra a výsledek. Mudrlant je cestovatel s mapou a batohem (scéna
// icons/hadej/cestovatel.webp v úvodu). Ve hře nahoře kompas (icons/hadej/kompas.webp s českými písmeny S, V, J, Z a střelkou
// strelka.webp) a karta s posledním tipem (vzdálenost naběhne počítadlem, od třetího špatného tipu i strana světa a střelka se otočí
// s mírným zákmitem; napsaný tip mimo data hry jen Tady nejsem), pod nimi nápovědy od obecných ke konkrétním (nová přibude po každém
// špatném tipu) a tipy s vzdáleností, dole řádek s tipem a našeptávačem. Výsledek: pohlednice (pohlednice.webp) s fotkou místa
// z Commons, názvem a razítkem Nalezeno nebo Nenalezeno, vlajkou státu jako poštovní známkou (look-flags.js), znakem města nebo
// státu jako nálepkou a pod ní razítka s krátkými údaji (Kde.postcardFacts, docs/sovicka/75-hadej-kde-pohlednice.md), XP, pořadí
// dne a všechny nápovědy. Vlajka a znak, které se nenačtou (bez internetu), zmizí. Při „omezit pohyb“ bez animací.
// Vzhled od 21. 12. 2026 (docs/sovicka/79-hadej-vzhled.md): nápovědy na různých papírech na staré mapě, číslo na modré pečeti, další nápověda
// jako zalepená obálka, karta posledního tipu jako telegram, Mudrlant cestovatel v hlavičce, razítko pohlednice se zrnem inkoustu.
// Čisté HTML nahoře (testy v Node: tests/hadej-ui.test.js), ovladač dole. Vzhled: src/input.css (oddíl Hádej a Hádej: nový vzhled). Popis: docs/sovicka/66-hadej.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./hadej-kde.js') : root.MudrlantHadejKde, isNode ? require('./hadej-ui.js') : root.MudrlantHadejUi, isNode ? require('./hadej.js') : root.MudrlantHadej,
        isNode ? require('./look-flags.js') : root.MudrlantFlags, isNode ? require('./hadej-kde-vysledek-ui.js') : root.MudrlantHadejKdeVysledekUi);
    if (isNode) module.exports = api;
    else root.MudrlantHadejKdeUi = api;
})(typeof self !== 'undefined' ? self : this, (Kde, U, H, Flags, Vysledek) => {
    'use strict';
    const { esc } = U;
    const ID = 'hadej-kde';

    const GAME = {
        id: ID, title: 'Hádej, kde jsem', lead: 'Mudrlant cestuje. Podle nápověd najdi, kde je.', art: Kde.ART, hero: 'cestovatel', heroClass: 'hadej-hero-kde', headArt: 'sova-cestovatel-hlava',
        loadingArt: 'kompas', guessIcon: 'map-pin', levels: Kde.LEVELS, xp: Kde.XP, unit: (n) => Kde.guessesText(n),
        dailyNote: 'Místo dne na mapě světa', levelNotes: { easy: 'slavná místa', medium: 'známá místa', hard: 'méně známá' },
        rules: [
            ['scroll-text', `Na začátku ${Kde.START_HINTS} nápovědy, po každém špatném tipu přibude další.`],
            ['compass', `Po tipu uvidíš vzdálenost, od ${Kde.DIRECTION_FROM}. špatného i směr. Název, který hra nezná, se nepočítá.`],
            ['trophy', `Méně tipů vyhrává, při shodě rychlejší čas. Do ${Kde.BONUS_GUESSES} tipů XP navíc.`]
        ]
    };
    // Písmena kompasu v procentech obrázku kompas.webp (scripts/hadej-art.py) a střed číselníku, kolem kterého se točí střelka
    const LETTERS = [['S', 49.8, 27.9], ['V', 81.2, 55.6], ['J', 49.7, 83.2], ['Z', 17.9, 55.0]];
    const DIAL = { x: 49.85, y: 54.91 };

    // --- HTML ---
    const counterHtml = (round) => `<i data-lucide="map-pin" class="h-4 w-4"></i><b data-hadej-points>${round.points}</b>`;
    // Kompas: střelka míří k místu od tipu (azimut), dokud směr neznáme, stojí šedě na severu
    const compassHtml = (direction) => `<div data-hadej-compass class="hadej-compass relative shrink-0" role="img" aria-label="${esc(direction ? `Kompas: místo leží od posledního tipu ${direction.side.to}` : `Kompas: směr ukáže od ${Kde.DIRECTION_FROM}. špatného tipu`)}">
            <img src="${U.ICONS}kompas.webp" alt="" class="hadej-compass-dial" draggable="false">
            ${LETTERS.map(([letter]) => `<span class="hadej-compass-letter hadej-at-${letter.toLowerCase()}" aria-hidden="true">${letter}</span>`).join('')}
            <img src="${U.ICONS}strelka.webp" alt="" data-hadej-needle class="hadej-needle${direction ? '' : ' hadej-needle-idle'}" draggable="false">
        </div>`;
    // Vzdálenost u státu: od středu tipnutého státu, od středu hledaného státu, mezi středy obou
    const CENTRE = { tip: 'od středu', ja: 'od mého středu', oba: 'mezi středy' };
    const lastCardHtml = (round, list) => {
        const last = list[list.length - 1];
        if (!last) {
            return `<div data-hadej-last aria-live="polite" class="hadej-note hadej-tone-start min-w-0 flex-1 rounded-2xl px-3 py-2">
                <p class="text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">Kde jsem?</p>
                <p class="text-[16px] font-black leading-tight text-slate-800 dark:text-slate-50">Čti nápovědy a tipni si místo.</p>
            </div>`;
        }
        const side = last.side ? `${last.side.arrow} ${last.side.to}` : last.right ? '' : `Směr od ${Kde.DIRECTION_FROM}. špatného tipu`;
        // Sousední stát (tip na stát vedle státu s místem): věta a jen šipka směru, ať se karta vejde na úzký telefon
        const neighbour = last.soused ? `${round.item.k === 'stat' ? 'Sousedím s tímto státem.' : 'Ležím v sousedním státě.'}${last.side ? ` ${last.side.arrow}` : ''}` : '';
        const big = (attr, text) => `<p ${attr} class="text-[19px] font-black leading-tight text-slate-800 dark:text-slate-50">${esc(text)}</p>`;
        const small = (text) => `<p class="text-[12px] font-bold leading-tight text-slate-600 dark:text-slate-300">${esc(text)}</p>`;
        // Napsaný tip mimo data hry: špatný tip bez vzdálenosti a směru. Město kolem místa (od 22. 12. 2026), stát kolem místa
        // a místo v hledaném celku: bez vzdálenosti (přání hráče 22. 12. 2026: „350 km“ a „Jsem uvnitř tohoto státu“ si odporovaly).
        // Tip na stát, který místo neobsahuje, nebo hledaný stát: vzdálenost od středu státu (bod státu v datech)
        // Napsané město nebo část státu hledaného místa (Kde.typedFeedback, hlášení hráče 22. 12. 2026): jako město z nabídky,
        // část státu bez vzdálenosti
        // Místo na hranici států (od 26. 12. 2026): tip na jeden z nich, u hledaného státu místo na jeho hranici, ostrov patří víc státům
        const border = round.item.k === 'stat' ? ['To místo leží na mé hranici.', 'Tipni si stát, který tam sahá.']
            : [round.item.k === 'ostrov' ? 'Do tohoto státu patřím jen zčásti.' : 'Ležím na hranici tohoto státu.', 'Tipni si místo na jeho hranici.'];
        const body = last.right ? '<p class="text-[17px] font-black leading-tight text-emerald-800 dark:text-emerald-200">Ano, tady jsem!</p>'
            : last.typed && !last.inside ? `${big('data-hadej-typed', 'Tady nejsem.')}${small('Vzdálenost ukáže tip z nabídky.')}`
            : last.inside === 'mesto' ? `${big('data-hadej-city', 'Jsem v tomto městě.')}${small(last.side ? side : 'Tipni si místo v něm.')}`
            : last.inside === 'hranice' ? `${big('data-hadej-border', border[0])}${small(border[1])}`
            : last.inside === 'oblast' ? `${big('data-hadej-region', 'Jsem v této oblasti.')}${small('Tipni si místo v ní.')}`
            : last.inside === 'stat' ? `${big('data-hadej-inside', 'Jsem uvnitř tohoto státu.')}${small('Tipni si místo v něm.')}`
            : last.inside === 'misto' ? `${big('data-hadej-inside', 'To místo leží ve mně.')}${small(round.item.k === 'stat' ? 'Tipni si stát, ve kterém leží.' : round.item.k === 'mesto' ? 'Tipni si město, ve kterém leží.' : 'Tipni si celek, ve kterém leží.')}`
            : `<p class="relative text-[19px] font-black leading-tight text-slate-800 dark:text-slate-50"><span data-hadej-km data-km="${Math.round(Number(last.km) || 0)}">${esc(last.kmText)}</span>${last.centre ? ` <span data-hadej-centre class="text-[12.5px] font-bold text-slate-600 dark:text-slate-300">${esc(CENTRE[last.centre])}</span>` : ''}</p>
                   ${small(last.near ? 'Jsem úplně blízko.' : neighbour || side)}`;
        return `<div data-hadej-last aria-live="polite" class="hadej-note hadej-tone-${last.right ? 'yes' : 'miss'} min-w-0 flex-1 rounded-2xl px-3 py-2">
            <p class="wrap-anywhere text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">Tip: ${esc(last.name)}</p>
            ${body}
        </div>`;
    };
    // Nápovědy: ve hře nejnovější nahoře hned pod kartou posledního tipu (jako stopy v Hádej, co jsem; hlášení hráče 24. 12. 2026:
    // nová nápověda přibyla dole a otevřená klávesnice ji schovala), nad nimi zalepená obálka s další. Papír patří k číslu nápovědy
    // (třída hadej-papir-N), pořadí v seznamu ho nemění. Od 23. 12. 2026 jen nápovědy, které podle tipů ještě mají smysl
    // (Kde.hintList, Kde.hintsLeft); ve výsledku odhalené i zbylé od první
    const hintsHtml = (round, { fresh = -1, all = false } = {}) => {
        const left = Kde.hintsLeft(round);
        const more = !all && !round.done && left > 0;
        const items = Kde.hintList(round).map((text, index) => `<li class="hadej-hint hadej-papir-${index % 6 + 1}${index === fresh ? ' hadej-hint-in' : ''}"><span class="hadej-hint-no" aria-hidden="true">${index + 1}</span><span class="min-w-0 flex-1">${esc(text)}</span></li>`);
        if (!all) items.reverse();
        return `<ol data-hadej-hints aria-label="${all ? 'Nápovědy' : 'Nápovědy, nejnovější první'}" class="hadej-hints flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto rounded-2xl p-1.5">
            ${more ? `<li class="hadej-hint hadej-hint-locked"><i data-lucide="lock" class="h-4 w-4 shrink-0"></i><span class="min-w-0 flex-1">Další nápověda přibude po dalším tipu. Zbývá ${left}.</span></li>` : ''}
            ${items.join('')}
        </ol>`;
    };
    // Tipy: jméno, vzdálenost a směr (od třetího špatného tipu); napsaný tip mimo data hry jen jméno, napsané město nebo část
    // státu hledaného místa jako tip z nabídky (ve městě, v oblasti)
    const guessesHtml = (list, { fresh = false } = {}) => {
        const wrong = list.filter(entry => !entry.right);
        if (!wrong.length) return '';
        const what = (entry) => (entry.inside === 'stat' ? 'uvnitř' : entry.inside === 'mesto' ? 've městě' : entry.inside === 'oblast' ? 'v oblasti'
            : entry.inside === 'misto' ? 'leží ve mně' : entry.inside === 'hranice' ? 'na hranici'
            : `${entry.soused ? 'soused · ' : ''}${entry.kmText}${entry.centre ? ` ${CENTRE[entry.centre]}` : ''}`);
        const pill = (entry) => (entry.typed && !entry.inside ? `<b>${esc(entry.name)}</b>`
            : `<b>${esc(entry.name)}</b> ${esc(what(entry))}${entry.side ? ` <span aria-label="${esc(entry.side.to)}">${entry.side.arrow}</span>` : ''}`);
        // Jeden vodorovný řádek, nejnovější tip vlevo (přání hráče 21. 12. 2026: několik řad tipů pod sebou se při klávesnici
        // useklo v půlce a vypadalo to, že se překrývá s nápovědami); starší tipy se odsunou doprava
        return `<ul data-hadej-guesses aria-label="Tvé tipy, nejnovější první" class="hadej-guesses hadej-guesses-row flex shrink-0 gap-1.5">
            ${[...wrong].reverse().map((entry, index) => `<li class="hadej-pill${fresh && index === 0 ? ' hadej-pill-in' : ''}">${pill(entry)}</li>`).join('')}
        </ul>`;
    };
    // Posuvný seznam: okraj, za kterým je další obsah, se ztratí do průhledna (hadej-fade-start nahoře či vlevo, hadej-fade-end dole
    // či vpravo), aby useknutý řádek nevypadal jako překrytí jiným prvkem
    const watchEdges = (el, axis) => {
        if (!el) return;
        const check = () => {
            const start = axis === 'x' ? el.scrollLeft : el.scrollTop;
            const rest = axis === 'x' ? el.scrollWidth - el.clientWidth - el.scrollLeft : el.scrollHeight - el.clientHeight - el.scrollTop;
            el.classList.toggle('hadej-fade-start', start > 2);
            el.classList.toggle('hadej-fade-end', rest > 2);
        };
        check();
        el.addEventListener('scroll', check, { passive: true });
        if (typeof ResizeObserver === 'function') new ResizeObserver(check).observe(el);
    };
    const lastDirection = (list) => [...list].reverse().find(entry => entry.side) || null;
    const playHtml = (round, list, ui) => `
        <div data-hadej="play" data-hadej-game="${ID}" class="fade-in flex h-full min-h-full w-full flex-col gap-2 bg-slate-50 p-3 short:gap-1.5 short:py-2 dark:bg-slate-900">
            ${U.headHtml(GAME, round, { counter: counterHtml(round), counterLabel: `Tipy: ${Kde.guessesText(round.points)}`, giveUp: true, confirm: ui.confirm, extra: `nápověda ${Kde.shownHints(round)} z ${Kde.hintsTotal(round)}` })}
            <div class="flex shrink-0 items-stretch gap-2.5">
                ${compassHtml(lastDirection(list))}
                ${lastCardHtml(round, list)}
            </div>
            ${hintsHtml(round, { fresh: ui.freshHint })}
            ${guessesHtml(list, { fresh: ui.fresh })}
            <p data-hadej-msg aria-live="polite" class="min-h-[1rem] shrink-0 text-center text-[12px] font-semibold leading-tight text-slate-600 dark:text-slate-300">${esc(ui.msg || '')}</p>
            ${U.guessBarHtml(GAME, ui, { placeholder: 'Tipni si místo', label: 'Tvůj tip: kde je Mudrlant' })}
        </div>`;

    // Výsledek: pohlednice s fotkou místa a razítkem
    const labelOf = (item, data) => {
        const kind = Kde.KINDS[item.k] ? Kde.KINDS[item.k].label : '';
        const land = Kde.statesText(item, data);
        return item.k === 'stat' ? kind : [item.ty || kind, land].filter(Boolean).join(', ');
    };
    // Vlajka státu, ve kterém místo leží (u státu jeho vlastní), podle jména státu z look-flags.js; znak města nebo státu z dat (P94)
    // U místa na hranici (od 26. 12. 2026) vlajky všech států pod sebou v razítku (hadej-flags-N)
    const flagsOf = (item, data) => {
        if (!Flags || typeof Flags.list !== 'function') return [];
        return Kde.statesOf(item, data).map(country => {
            const flag = Flags.list().find(entry => entry && entry.name === country.n);
            return flag ? { file: flag.file, hash: flag.hash, country: country.n } : null;
        }).filter(Boolean);
    };
    const flagOf = (item, data) => flagsOf(item, data)[0] || null;
    // Obrázek z Commons (náhled, při chybě původní soubor, pak prvek zmizí: wireBadges)
    const badgeImg = (image, core, alt) => `<img data-hadej-badge-img src="${esc(core.commonsPhotoUrl(image.file, image.hash, 120))}" data-alt-src="${esc(core.commonsFileUrl(image.file, image.hash))}" alt="${esc(alt)}" class="hadej-badge-img" decoding="async" draggable="false">`;
    const badgesHtml = (item, ui) => {
        if (!ui.core || !ui.core.commonsPhotoUrl) return '';
        const flags = flagsOf(item, ui.data);
        const arms = Kde.armsOf(item);
        const armsAlt = item.k === 'stat' ? `Státní znak: ${item.n}` : `Znak města ${item.n}`;
        const stamp = (flag) => `<span data-hadej-badge="vlajka" class="hadej-badge hadej-postcard-flag">${badgeImg(flag, ui.core, `Vlajka: ${flag.country}`)}</span>`;
        return (flags.length > 1 ? `<div data-hadej-flags class="hadej-flags hadej-flags-${Math.min(flags.length, 5)}">${flags.map(stamp).join('')}</div>` : flags.map(stamp).join(''))
            + (arms ? `<span data-hadej-badge="znak" class="hadej-badge hadej-postcard-arms">${badgeImg(arms, ui.core, armsAlt)}</span>` : '');
    };
    // Razítka s krátkými údaji pod pohlednicí (obyvatelé, výška, rok, hlavní město), každé jinou barvou a jinak natočené
    const factsHtml = (item, ui) => {
        const facts = Kde.postcardFacts(item, ui.data);
        if (!facts.length) return '';
        return `<ul data-hadej-facts aria-label="Údaje o místě" class="hadej-facts${ui.celebrate ? ' hadej-facts-in' : ''}">
            ${facts.map(fact => `<li class="hadej-fact"><b>${esc(fact.value)}</b><span>${esc(fact.label)}</span></li>`).join('')}
        </ul>`;
    };
    const postcardHtml = (round, ui) => {
        const won = round.won;
        return `<div data-hadej-postcard class="hadej-postcard${ui.celebrate ? ' hadej-postcard-in' : ''} relative shrink-0">
            <img src="${U.ICONS}pohlednice.webp" alt="" class="hadej-postcard-art" draggable="false">
            <div data-hadej-photo-box class="hadej-postcard-photo">
                <img src="icons/topics/${Kde.ART}.webp" alt="" class="hadej-postcard-fallback" draggable="false">
                ${U.photoHtml(round.item, ui.core, { cls: 'hadej-photo', width: 500, alt: round.item.n })}
            </div>
            ${badgesHtml(round.item, ui)}
            <div class="hadej-postcard-text"><div class="hadej-postcard-label">
                <p class="text-[10.5px] font-bold uppercase tracking-wider text-gold-800">Pozdrav</p>
                <h3 data-hadej-answer class="hadej-answer text-[17px] font-black leading-tight text-slate-900">${esc(round.item.n)}</h3>
                <p class="text-[11.5px] font-bold leading-tight text-gold-900">${esc(labelOf(round.item, ui.data))}</p>
            </div></div>
            <span class="hadej-stamp hadej-stamp-card ${won ? 'hadej-stamp-ok' : 'hadej-stamp-no'}${ui.celebrate ? ' hadej-stamp-in' : ''}" aria-hidden="true">${won ? 'Nalezeno' : 'Nenalezeno'}</span>
            <div class="vahy-sparks hadej-sparks" data-hadej-sparks></div>
        </div>
        ${factsHtml(round.item, ui)}`;
    };
    // „i“ (zdroj obrázku, photo-source.js) jako papírový štítek vlevo dole na fotce pohlednice (vpravo dole je znak): jedno pro fotku,
    // vlajku i znak, jen ty, které se načetly (popisek z alt); ukáže se s prvním načteným. Pohlednice je až ve výsledku, okno ukáže vše
    const wireSources = (rootEl) => {
        const Source = typeof self !== 'undefined' ? self.MudrlantPhotoSource : null;
        const box = rootEl && rootEl.querySelector('.hadej-postcard-photo');
        if (!Source || !Source.attach || !box) return;
        const entry = (img, label) => ({ url: img.getAttribute('src'), label });
        const loaded = () => [
            ...Array.from(box.querySelectorAll('img[data-hadej-photo].hadej-loaded')).map(img => entry(img, `Fotka: ${img.getAttribute('alt') || ''}`)),
            ...Array.from(rootEl.querySelectorAll('[data-hadej-badge].hadej-loaded img[data-hadej-badge-img]')).map(img => entry(img, img.getAttribute('alt') || ''))
        ];
        const button = Source.attach(box, loaded, { secret: false, place: 'bl', tone: 'paper', small: true, hidden: true });
        const show = () => { if (button && button.isConnected && Source.sourcesOf(button).length) button.classList.remove('hidden'); };
        rootEl.querySelectorAll('img[data-hadej-photo], img[data-hadej-badge-img]').forEach(img => img.addEventListener('load', () => setTimeout(show, 0)));
        show();
    };
    // Vlajka a znak: po načtení se ukážou (třída hadej-loaded), při chybě zkusí původní soubor, pak zmizí celý prvek
    const wireBadges = (rootEl) => {
        if (!rootEl) return;
        rootEl.querySelectorAll('img[data-hadej-badge-img]').forEach(img => {
            const box = img.closest('[data-hadej-badge]');
            const settle = () => { if (box) box.classList.add('hadej-loaded'); };
            const fail = () => {
                const next = img.dataset.altSrc;
                if (next) { img.dataset.altSrc = ''; img.src = next; return; }
                if (box) box.remove(); else img.remove();
            };
            img.addEventListener('load', settle);
            img.addEventListener('error', fail);
            // Obrázek už hotový před napojením (z mezipaměti, nebo chyba): hned podle výsledku
            if (img.complete) { if (img.naturalWidth) settle(); else fail(); }
        });
    };
    const timeText = (ms) => { const s = Math.max(1, Math.round(ms / 1000)); return s >= 60 ? `${Math.floor(s / 60)}\u00a0min ${s % 60}\u00a0s` : `${s}\u00a0s`; };
    const verdictHtml = (round, ui) => {
        const good = round.won && round.points <= Kde.BONUS_GUESSES;
        const art = !round.won ? 'sova-premysleni' : round.points === 1 ? 'sova-vitez' : 'sova-radost';
        const streak = round.mode === 'daily' && !round.archive && ui.streak > 1 ? ` · série ${ui.streak} dní` : '';
        // Nalezeno tipem na celek (od 22. 12. 2026: katedrála u kaple v ní)
        const whole = Kde.winningGuess(round, ui.data);
        const same = whole && whole.q !== round.item.q && Kde.sameNamed(round, whole);
        const facts = same ? `Platí i ${Kde.typeWord(whole)} ${whole.n}, jmenuje se stejně · ${timeText(round.ms)}`
            : whole && whole.q !== round.item.q ? `Tip ${whole.n} platí, jsem jeho součástí · ${timeText(round.ms)}`
            : round.won ? `Nápovědy: ${Kde.shownHints({ ...round, done: false })} · ${timeText(round.ms)}` : `Tipy: ${round.points} · nápovědy: ${Kde.hintsTotal(round)}`;
        return `<div data-verdict tabindex="-1" class="sort-pop flex shrink-0 items-center gap-2.5 rounded-2xl border px-3 py-1.5 outline-none ${good ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/30' : 'border-gold-200 bg-gold-50 dark:border-gold-800 dark:bg-gold-900/30'}">
            ${ui.uiArt(art, 'h-11 w-11 -my-1')}
            <div class="min-w-0 flex-1">
                <p class="font-black leading-tight ${good ? 'text-emerald-800 dark:text-emerald-200' : 'text-gold-900 dark:text-gold-100'}">${esc(Kde.resultTitle(round))}${round.won ? ` <span class="text-[13px]">· ${esc(Kde.guessesText(round.points))}${esc(streak)}</span>` : ''}</p>
                <p class="text-[12px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(facts)}</p>
                ${ui.xpHtml || ''}
            </div>
        </div>`;
    };
    // Výsledek: tlačítka Mapa tipů (hadej-kde-vysledek-ui.js) a Nápovědy vedle sebe. Tipy se vzdáleností a směrem jsou v okně mapy, bez mapy
    // je místo ní řádek tipů. Nápovědy byly dřív seznam ve zbylém místě: zbyl z něj proužek, který se posouval sám (hráč 30. 12. 2026)
    const tipsRow = (round, list, ui) => {
        const map = Vysledek.mapButton(round, list, ui.data);
        const hints = '<button type="button" data-action="hadej-kde-napovedy" class="hadej-mapa-btn btn-3d-light"><i data-lucide="lightbulb" class="h-4 w-4 shrink-0"></i> Nápovědy</button>';
        return `<div data-hadej-okna class="hadej-okna flex min-w-0 shrink-0 items-center gap-2">${map}${hints}${U.wikiHtml(round.item)}${map || !list.some(tip => !tip.right) ? '' : `<div class="min-w-0 flex-1">${guessesHtml(list)}</div>`}</div>`;
    };
    const doneHtml = (round, list, ui) => `
        <div data-hadej="done" data-hadej-game="${ID}" class="fade-in flex h-full min-h-full w-full flex-col gap-2 bg-slate-50 p-3 short:gap-1.5 short:py-2 dark:bg-slate-900">
            ${U.headHtml(GAME, round, { counter: counterHtml(round), counterLabel: `Tipy: ${Kde.guessesText(round.points)}` })}
            ${postcardHtml(round, ui)}
            ${verdictHtml(round, ui)}
            ${round.mode === 'daily' && ui.rankHtml ? ui.rankHtml : ''}
            ${tipsRow(round, list, ui)}
            <div class="mt-auto flex shrink-0 gap-2">
                ${round.archive ? `<button type="button" data-action="archiv-back" data-archiv-day="${esc(round.day)}" class="btn-3d-light flex min-h-[3rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-4 text-base font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="calendar-range" class="h-5 w-5"></i> Archiv</button>`
                    : `<button type="button" data-action="${ID}-intro" class="btn-3d-light flex min-h-[3rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-4 text-base font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="compass" class="h-5 w-5"></i> Výběr</button>`}
                ${Vysledek.shareButton(round)}
                <button type="button" data-action="${ID}-start" class="btn-3d flex min-h-[3rem] min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-base font-black text-white ${ui.style.button}"><i data-lucide="shuffle" class="h-5 w-5"></i> ${round.mode === 'daily' ? 'Hrát volně' : 'Další místo'}</button>
            </div>
        </div>`;

    // --- Ovladač (prohlížeč) ---
    // deps jako u hadej-co-ui.js: appContent, setScreen, getScreen, renderHome, renderIcons, updateControlsUI, closePlaceInfo, uiArt,
    // readJson, writeJson, getDayKey, xpLine, isLoading, awardXp, style, card, cardTitle, sound, rank, archive, loadData, core, reducedMotion
    const createController = (deps) => {
        let view = null;
        let round = null;
        let data = null;
        let token = 0;
        let fromHome = false;
        let startedAt = 0;
        let msg = '';
        let msgTimer = 0;
        let confirm = false;
        let confirmTimer = 0;
        let xpHtml = '';
        let celebrate = false;
        let needle = 0; // natočení střelky (stupně, roste dál přes 360, ať se točí kratší cestou)
        let guessUi = null;
        const calm = () => U.calmOf(deps);
        const load = () => Kde.parse(deps.readJson(Kde.KEY));
        const save = (state) => deps.writeJson(Kde.KEY, state);
        const today = () => deps.getDayKey();
        const loadData = U.dataLoader(() => deps.loadData(Kde.DATA_URL), Kde.prepare);
        const sound = (name) => { if (deps.sound) deps.sound.play(name); };
        const q = (sel) => deps.appContent.querySelector(sel);
        const rankHtml = () => (deps.rank && round && round.mode === 'daily' && view === 'done' ? deps.rank.strip(ID, round.day, { archive: Boolean(round.archive) }) : '');
        const ui = (extra = {}) => {
            const state = load();
            return {
                uiArt: deps.uiArt, style: deps.style, card: deps.card, cardTitle: deps.cardTitle, day: today(), core: deps.core, data: round ? Kde.dataOf(round, data) : data,
                streak: Kde.dailyStreak(state, today()), xpLeft: Kde.xpLeftToday(state, today()), archive: Boolean(deps.archive && deps.archive.has(ID)),
                rankHtml: rankHtml(), msg, confirm, xpHtml, celebrate, freshHint: -1, ...extra
            };
        };
        const list = () => (round && data ? Kde.guesses(round, data) : []);

        const keep = () => { if (round && !round.done && !round.archive) save(Kde.savePlay(load(), round)); };
        // I s už hotovým kolem (finishNow po správném tipu), jinak by se čas posledního úseku ztratil, stejně jako v hadej-co-ui.js
        const pauseClock = () => { if (startedAt && round) { round = Kde.setTime(round, round.ms + (Date.now() - startedAt)); keep(); } startedAt = 0; };
        const runClock = () => { if (!startedAt && round && !round.done && view === 'play') startedAt = Date.now(); };
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) pauseClock(); else runClock(); });

        // Střelka: z dosavadního natočení na nový azimut kratší cestou (s CSS přechodem se zákmitem; při omezeném pohybu hned)
        const turnNeedle = (degrees, animate) => {
            const el = q('[data-hadej-needle]');
            if (!el) return;
            if (degrees === null) { el.style.setProperty('--needle', `${needle}deg`); return; }
            const delta = ((degrees - needle) % 360 + 540) % 360 - 180;
            const target = needle + delta;
            if (!animate || calm()) { needle = target; el.style.setProperty('--needle', `${needle}deg`); return; }
            el.style.setProperty('--needle', `${needle}deg`);
            void el.offsetWidth;
            el.classList.add('hadej-needle-turn');
            needle = target;
            el.style.setProperty('--needle', `${needle}deg`);
        };

        const paint = (html, { focus = null, top = true, keepScroll = false } = {}) => {
            deps.setScreen(ID);
            if (deps.closePlaceInfo) deps.closePlaceInfo();
            const kept = view === 'play' && U.swapPlay(deps.appContent, html, { keepScroll });
            if (!kept) deps.appContent.innerHTML = html;
            deps.renderIcons(deps.appContent);
            if (top) deps.appContent.scrollTo(0, 0);
            deps.updateControlsUI();
            const wrap = deps.appContent.firstElementChild;
            if (!wrap) return;
            if (!kept) guessUi = null;
            if (view === 'play') {
                if (!kept) guessUi = U.attachGuess(wrap.querySelector('[data-hadej-form]'), {
                    getIndex: () => (data ? (round ? Kde.dataOf(round, data) : data).index : []),
                    skip: () => new Set(round ? round.log.filter(entry => entry[0] === 'g').map(entry => entry[1]) : []),
                    said: () => H.textKeys(round ? round.log : []),
                    onGuess: (qid) => guessNow(qid),
                    onText: (text) => guessNow('', text),
                    onReject: (text) => note(text),
                    unknown: (text) => (round && Kde.unknownText(round, text, data) ? 'Tohle místo hra nezná.' : ''),
                    calm
                });
                const hints = wrap.querySelector('[data-hadej-hints]');
                watchEdges(hints, 'y');
                watchEdges(wrap.querySelector('[data-hadej-guesses]'), 'x');
            }
            if (view === 'done') {
                U.wirePhotos(wrap, { info: false });
                wireBadges(wrap);
                wireSources(wrap);
                watchEdges(wrap.querySelector('[data-hadej-guesses]'), 'x');
                U.fitAnswer(wrap);
                const verdict = wrap.querySelector('[data-verdict]');
                if (verdict) verdict.focus({ preventScroll: true });
                if (round && round.mode === 'daily' && deps.rank) deps.rank.sync(ID, round.day, { value: Kde.rankValue(round), variant: Kde.rankVariant(round) }, { archive: Boolean(round.archive) });
            }
            if (focus) { const el = wrap.querySelector(focus); if (el) el.focus({ preventScroll: true }); }
        };
        const render = (options = {}, extra = {}) => {
            if (view !== 'play') pauseClock();
            if (view === 'intro') paint(U.introHtml(GAME, load(), ui()), options);
            else if (view === 'loading') paint(U.loadingHtml(GAME, ui(), 'Balím batoh'), options);
            else if (view === 'error') paint(U.errorHtml(GAME, ui()), options);
            else if (view === 'done' && round) paint(doneHtml(round, list(), ui(extra)), options);
            else if (round) {
                const guesses = list();
                const direction = lastDirection(guesses);
                paint(playHtml(round, guesses, ui(extra)), { top: false, ...options });
                turnNeedle(direction ? direction.degrees : null, Boolean(extra.turn));
                runClock();
            }
        };
        const note = (text) => {
            msg = text;
            const el = q('[data-hadej-msg]');
            if (el) el.textContent = text;
            if (msgTimer) clearTimeout(msgTimer);
            msgTimer = text ? setTimeout(() => { msg = ''; const again = q('[data-hadej-msg]'); if (again) again.textContent = ''; }, 2800) : 0;
        };

        const open = () => { pauseClock(); fromHome = false; view = 'intro'; round = null; render(); };
        const leave = () => { pauseClock(); token++; fromHome = false; view = null; round = null; confirm = false; deps.renderHome(); };
        const back = () => {
            if (round && round.archive && view !== 'intro') { const day = round.day; leave(); if (deps.archive) deps.archive.back(day); return; }
            if (view === 'intro' || view === null || fromHome) leave(); else open();
        };
        const begin = (made) => {
            round = made;
            msg = '';
            confirm = false;
            xpHtml = '';
            celebrate = false;
            needle = 0;
            view = round.done ? 'done' : 'play';
            render({}, { freshHint: round.log.length || calm() ? -1 : 0 });
            if (view === 'play' && !round.log.length) sound('hadej-karta');
        };
        const startDaily = async (archiveDay = '') => {
            const day = archiveDay || today();
            const mine = ++token;
            view = 'loading';
            render();
            try {
                data = await loadData();
                if (mine !== token) return;
                const made = Kde.dailyRound(data, day);
                if (!made) throw new Error('Hádanku dne nejde sestavit');
                if (archiveDay) { begin({ ...made, archive: true }); return; }
                const state = load();
                const done = Kde.dailyDone(state, day);
                const shown = done ? Kde.doneRound(done, data, day) : null;
                if (done && shown) begin(shown);
                else begin(Kde.resumeRound(state, data, day) || made);
            } catch (error) {
                if (mine !== token) return;
                view = 'error';
                render();
            }
        };
        const startPractice = async (resume = false) => {
            fromHome = false;
            const mine = ++token;
            view = 'loading';
            render();
            try {
                data = await loadData();
                if (mine !== token) return;
                const state = load();
                const made = (resume && state.play && state.play.mode === 'practice' ? Kde.resumeRound(state, data, today()) : null)
                    || Kde.practiceRound(data, state.last.level, H.practiceSeed(), state.recent);
                if (!made) throw new Error('Hádanku nejde sestavit');
                begin(made);
                keep();
            } catch (error) {
                if (mine !== token) return;
                view = 'error';
                render();
            }
        };

        const finishNow = () => {
            pauseClock();
            const archived = round.archive;
            const outcome = archived ? null : Kde.finish(deps.readJson(Kde.KEY), round, today());
            if (outcome) save(outcome.state);
            const bonus = round.won && round.points <= Kde.BONUS_GUESSES;
            const xp = archived
                ? (deps.archive ? deps.archive.finish(ID, round.day, { base: round.won ? Kde.XP.daily + (bonus ? Kde.XP.bonus : 0) : Kde.XP.giveUp, note: round.won ? `${Kde.resultTitle(round)} · ${Kde.guessesText(round.points)}` : 'Nenalezeno', ok: round.won }) : { total: 0, parts: [], note: '' })
                : outcome.xp.total || outcome.xp.note ? deps.awardXp(outcome.xp, round.mode === 'daily' ? round.day : '') : outcome.xp;
            xpHtml = U.xpHtmlOf(deps, xp);
            celebrate = !calm();
            view = 'done';
            render();
            sound(round.won ? 'hadej-uhodnuto' : 'wrong');
            if (bonus) U.sparks(q('[data-hadej-sparks]'), calm());
            celebrate = false;
        };
        // Tip: qid = místo z dat hry, text = napsaný tip mimo data hry (špatný tip bez vzdálenosti a směru)
        const guessNow = (qid, text = '') => {
            if (!round || round.done || view !== 'play' || !data) return;
            const before = Kde.shownHints(round);
            round = text ? Kde.guessText(round, text, data) : Kde.guess(round, qid, data);
            if (round.done) { finishNow(); return; }
            keep();
            confirm = false;
            msg = '';
            const added = Kde.shownHints(round) > before;
            render({}, { fresh: !calm(), freshHint: added && !calm() ? Kde.shownHints(round) - 1 : -1, turn: true });
            sound('wrong');
            if (added && deps.sound) deps.sound.follow('hadej-karta');
            const card = q('[data-hadej-last]');
            if (card && !calm()) card.classList.add('hadej-shake');
            // Počítadlo jen u vzdáleností od 10 km (blízký tip má hned svůj text: méně než 1 km, 3 km)
            const km = q('[data-hadej-km]');
            const played = round;
            if (km && Number(km.dataset.km) >= 10) U.countUp(km, Number(km.dataset.km), { ms: 750, calm: calm(), format: (n) => Kde.distanceText(played, n) });
        };
        const giveUpNow = () => {
            if (!round || round.done || view !== 'play') return;
            if (!confirm) {
                confirm = true;
                render({ focus: `[data-action="${ID}-giveup"]`, keepScroll: true });
                if (confirmTimer) clearTimeout(confirmTimer);
                confirmTimer = setTimeout(() => { if (confirm && view === 'play') { confirm = false; render({ keepScroll: true }); } }, 3500);
                return;
            }
            confirm = false;
            round = Kde.giveUp(round);
            finishNow();
        };

        // Okno Mapa tipů a sdílení hádanky dne
        const result = Vysledek.createController(deps, () => (view === 'done' && round && data ? { round, list: list(), data } : {}), watchEdges);
        const actions = {
            [`${ID}-open`]: () => { if (!deps.isLoading || !deps.isLoading()) open(); },
            [`${ID}-intro`]: () => open(),
            [`${ID}-daily`]: () => startDaily(),
            [`${ID}-today`]: () => { if (deps.isLoading && deps.isLoading()) return; fromHome = true; startDaily(); },
            [`${ID}-start`]: () => startPractice(false),
            [`${ID}-resume`]: () => startPractice(true),
            [`${ID}-level`]: (button) => {
                if (!Kde.LEVELS[button.dataset.level]) return;
                const state = load();
                save({ ...state, last: { ...state.last, level: button.dataset.level } });
                render({ focus: `[data-level="${button.dataset.level}"]`, top: false });
            },
            [`${ID}-giveup`]: () => giveUpNow(),
            // Všechny nápovědy hádanky v okně, stejné lístky jako ve hře
            [`${ID}-napovedy`]: () => {
                if (view !== 'done' || !round || !deps.showDialog) return;
                const shown = deps.showDialog('Nápovědy', `<div class="hadej-okno flex flex-col" data-hadej-game="${ID}">${hintsHtml(round, { all: true })}</div>`);
                if (shown) watchEdges(shown.querySelector('[data-hadej-hints]'), 'y');
            },
            ...result.actions
        };
        return {
            actions, open, leave, back,
            today: () => ({ ...Kde.homeView(load(), today()), action: `${ID}-today` }),
            startArchive: (day) => { if (deps.isLoading && deps.isLoading()) return; pauseClock(); fromHome = false; startDaily(day); },
            isPlaying: () => deps.getScreen() === ID && (view === 'play' || view === 'loading'),
            place: () => ({ icon: 'compass', art: Kde.ART, text: round && view !== 'intro' && round.archive && deps.archive ? deps.archive.label(round.day) : 'Hádej, kde jsem' }),
            games: () => load().games,
            debug: () => ({ view, round, data, needle, guess: guessUi ? guessUi.debug() : null })
        };
    };

    return { GAME, LETTERS, DIAL, compassHtml, lastCardHtml, hintsHtml, guessesHtml, flagOf, flagsOf, badgesHtml, factsHtml, postcardHtml, wireBadges, verdictHtml, playHtml, doneHtml, labelOf, createController };
});
