// Cestovní pas na obrazovce: osobní stránka s mapou světa, razítkové stránky světadílů, seznam chybějících států a konec cesty.
// Pravidla, stav a výběr otázek má passport.js, kresbu razítek passport-razitko.js, mapu passport-mapa.js, vzhled .pas-* v src/input.css.
// HTML funkce jsou čisté (testy v tests/passport.test.js). create(ctx) volá app.js: ctx dává pomocníky aplikace, ovladač otevírá okno
// pasu, listuje a vede hru Vyrazit na cestu (pool.kind 'cesta'). Hra sama běží v tréninku app.js, tady se jen vybírá stát, počítá se
// skóre a po poslední otázce se otevře pas s novými razítky. Žádné inline styly (CSP).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const need = (name, file) => root[name] || (isNode ? require(file) : null);
    const api = factory(need('MudrlantPassport', './passport.js'), need('MudrlantPassportRazitko', './passport-razitko.js'), need('MudrlantPassportMapa', './passport-mapa.js'), need('MudrlantCore', './quiz-core.js'));
    if (isNode) module.exports = api;
    else root.MudrlantPassportUi = api;
})(typeof self !== 'undefined' ? self : this, (Passport, Razitko, Mapa, Core) => {
    'use strict';
    const esc = (text) => Core.escapeHtml(String(text));
    const plural = Passport.plural;
    const ink = (continentId) => `pas-c-${continentId}`;

    // --- Razítka ---
    // Název a datum přečte čtečka z textu, kresba je jen obrázek. order = pořadí bouchnutí nových razítek
    const stampHtml = (cell, order, reduced) => `<li data-pas-cell="${esc(cell.id)}"${cell.fresh ? ' data-pas-fresh' : ''} title="${esc(`${cell.name}: ${Passport.dayLabel(cell.day)}`)}" class="pas-policko ${ink(cell.continent)}">
            <span class="pas-ink ${cell.fresh && !reduced ? `pas-thud ${Passport.delayOf(order)}` : ''}">${Razitko.stampSvg(cell)}</span>
            <span class="sr-only">${esc(`${cell.name}, razítko: ${Passport.dayLabel(cell.day)}`)}</span>${cell.fresh ? '<span class="pas-nove">Nové</span>' : ''}
        </li>`;
    const bigStampHtml = (continent, { fresh = false, reduced = false, order = 0 } = {}) => `<li data-pas-big="${continent.id}" title="${esc(`${continent.name}: všechny státy, ${Passport.dayLabel(continent.doneDay)}`)}" class="pas-policko pas-velke ${ink(continent.id)}">
            <span class="pas-ink pas-big ${fresh && !reduced ? `pas-thud ${Passport.delayOf(order)}` : ''}">${Razitko.bigSvg(continent)}</span>
            <span class="sr-only">${esc(`Velké razítko: ${continent.name} kompletní, všechny státy (${continent.total})`)}</span>
        </li>`;
    // Mřížka razítek: málo razítek dostane větší políčka (2 sloupce), jinak 3 sloupce a 4 řady. Nová razítka bouchnou po sobě, velká po nich.
    const gridHtml = (cells, bigs, { reduced = false, label }) => {
        const slots = cells.length + bigs.length * Passport.BIG_CELLS;
        const fresh = cells.filter(cell => cell.fresh);
        const size = slots <= 6 ? 'pas-mrizka-6' : slots <= 12 ? 'pas-mrizka-12' : 'pas-mrizka-15';
        return `<ol class="pas-mrizka ${size}" aria-label="${esc(label)}">${bigs.map((continent, index) => bigStampHtml(continent, { fresh: continent.doneFresh, reduced, order: fresh.length + index })).join('')}${cells.map(cell => stampHtml(cell, Math.max(0, fresh.indexOf(cell)), reduced)).join('')}</ol>`;
    };

    // --- Osobní stránka ---
    // Strojově čitelný řádek dole v pase (jen ozdoba): 30 znaků z jména a počtů, bez diakritiky
    const MRZ = 30;
    const mrz = (pass, name) => {
        const plain = (text) => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '<').replace(/^<|<$/g, '');
        const pad = (text) => text.slice(0, MRZ).padEnd(MRZ, '<');
        return [pad(`P<MUDRLANT<<${plain(name)}`), pad(`${String(pass.have).padStart(3, '0')}${pass.continents.map(continent => `${continent.id}${String(continent.have).padStart(2, '0')}`).join('')}`)];
    };
    const field = (label, value, attrs = '') => `<div class="min-w-0"><dt class="pas-popisek">${label}</dt><dd ${attrs} class="pas-udaj">${value}</dd></div>`;
    const tabHtml = (continent) => {
        const percent = continent.total ? Math.round(continent.have / continent.total * 100) : 0;
        const label = `${continent.name}: ${continent.have} z ${continent.total} států${continent.complete ? ', kompletní' : ''}${continent.fresh ? `, ${plural(continent.fresh, 'nové razítko', 'nová razítka', 'nových razítek')}` : ''}`;
        return `<li class="min-w-0"><button type="button" data-pas-go="${continent.firstPage}" aria-label="${esc(label)}" class="pas-zalozka ${ink(continent.id)}${continent.complete ? ' pas-zalozka-cela' : ''}">
                <span class="pas-zalozka-vypln" data-progress="${percent}" aria-hidden="true"></span>
                <span class="pas-zalozka-nazev">${esc(continent.name.replace(' a ', ' a\u00a0'))}</span>
                <span class="pas-zalozka-pocet"><span data-pas-count="${continent.id}">${continent.have}/${continent.total}</span>${continent.complete ? '<i data-lucide="check" class="h-3.5 w-3.5" aria-hidden="true"></i>' : continent.fresh ? `<b class="pas-plus">+${continent.fresh}</b>` : ''}</span>
            </button></li>`;
    };
    // holder = { name, photo (HTML obrázku hráče) }
    const coverHtml = (pass, { canShare = false, holder = {} } = {}) => {
        const name = holder.name || 'Mudrlant';
        return `
        <div class="flex items-stretch gap-3">
            <span class="pas-foto">${holder.photo || ''}</span>
            <dl class="flex min-w-0 flex-1 flex-col justify-between">
                <div class="${canShare ? 'pr-9' : ''}">${field('Jméno', esc(name))}</div>
                <div class="flex gap-5">${field('Razítka', `${pass.have} z ${pass.total}`, 'data-pas-total')}${pass.issued ? field('Vydáno', esc(Passport.formatDay(pass.issued)), 'data-pas-vydano') : ''}</div>
            </dl>
            ${canShare ? '<button type="button" data-pas-share aria-label="Sdílet pas" title="Sdílet pas" class="pas-sdilet"><i data-lucide="share-2" class="h-5 w-5"></i></button>' : ''}
        </div>
        <div class="pas-mapa"><canvas data-pas-mapa role="img" aria-label="${esc(`Mapa světa: barevně ${plural(pass.have, 'stát', 'státy', 'států')} s razítkem z ${pass.total}`)}"></canvas></div>
        <ul class="pas-zalozky">${pass.continents.map(tabHtml).join('')}</ul>
        <p class="pas-pravidla">${esc(Passport.RULES)}</p>`;
    };

    // --- Stránka světadílu ---
    const EMPTY_PAGE = 'Tady ještě žádné razítko není. Vyraz na cestu a první je tvoje.';
    const headHtml = (title, side, cls, extra = '') => `<div class="pas-hlava ${cls}"><h3 class="pas-nadpis">${esc(title)}</h3>${extra}<span class="pas-hlava-pocet">${side}</span></div>`;
    const continentHtml = (page, { reduced = false } = {}) => {
        const continent = page.continent;
        const source = Passport.pageSources(page).length ? '<span data-pas-source class="flex shrink-0 items-center"></span>' : '';
        return `${headHtml(continent.name, `${continent.have} z ${continent.total}`, ink(continent.id), source)}
        ${page.cells.length || page.big ? gridHtml(page.cells, page.big ? [continent] : [], { reduced, label: `Razítka: ${continent.name}` }) : `<p data-pas-prazdna class="pas-prazdna">${esc(EMPTY_PAGE)}</p>`}`;
    };
    // Které státy světadílu ještě chybí: jen jména, seznam se vejde na stránku i pro Afriku
    const missingHtml = (continent) => `${headHtml(continent.name, plural(continent.missing.length, 'stát chybí', 'státy chybí', 'států chybí'), ink(continent.id))}
        <ul data-pas-chybi-seznam class="pas-chybi-seznam${continent.missing.length > 40 ? ' pas-chybi-hodne' : ''}">${continent.missing.map(country => `<li>${esc(country.name)}</li>`).join('')}</ul>`;

    // --- Celé okno ---
    const arrow = (dir, disabled) => `<button type="button" data-pas-${dir} ${disabled ? 'disabled' : ''} aria-label="${dir === 'prev' ? 'Předchozí stránka' : 'Další stránka'}" class="pas-sipka"><i data-lucide="chevron-${dir === 'prev' ? 'left' : 'right'}" class="h-5 w-5"></i></button>`;
    // Tlačítko Vyrazit na cestu: jen státy bez razítka; area = světadíl, prázdné = celý svět. Na konci cesty je světadíl v záhlaví stránky,
    // tlačítko tam má jen počet otázek (again).
    const tripButton = (pass, area, again = false) => {
        const size = Passport.tripSize(pass, area);
        if (!size) return '';
        const where = area ? pass.continents.find(continent => continent.id === area).name : 'Celý svět';
        const count = plural(size, 'otázka', 'otázky', 'otázek'), text = again ? 'Další cesta' : 'Vyrazit na cestu';
        return `<button type="button" data-pas-cesta="${area}" aria-label="${esc(`${text}: ${where}, ${count} na státy bez razítka`)}" class="pas-cesta btn-3d"><span class="pas-cesta-nazev">${text}</span><span class="pas-cesta-popis">${esc(again ? count : `${where} · ${count}`)}</span></button>`;
    };
    const frame = ({ at, total, label, body, foot, bar, cls = '' }) => `
        <div data-pas data-pas-page="${at}" class="flex flex-col gap-2">
            <div data-pas-book class="pas-strana ${cls}" aria-live="polite" aria-label="${esc(label)}">${body}
                <div class="pas-pata">${foot}${total ? `<span data-pas-where class="pas-cislo">${at + 1} / ${total}</span>` : ''}</div>
            </div>
            <div class="flex items-center gap-2">${bar}</div>
        </div>`;
    // index = číslo stránky, missing = místo razítek seznam chybějících států, turn = třída otočení listu
    const passHtml = (pass, index, options = {}) => {
        const at = Math.max(0, Math.min(pass.pages.length - 1, Number(index) || 0));
        const page = pass.pages[at];
        const cover = page.kind === 'cover';
        const continent = page.continent;
        const missing = !cover && Boolean(options.missing) && continent.missing.length > 0;
        const foot = cover ? `<span class="pas-mrz" aria-hidden="true">${mrz(pass, (options.holder && options.holder.name) || 'Mudrlant').map(line => `<span>${esc(line)}</span>`).join('')}</span>`
            : missing ? '<button type="button" data-pas-chybi data-x-back class="pas-odkaz"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět na razítka</button>'
            : continent.complete ? '<span class="pas-odkaz pas-hotovo">Máš všechna razítka</span>'
            : `<button type="button" data-pas-chybi class="pas-odkaz">${esc(`Chybí ${plural(continent.missing.length, 'stát', 'státy', 'států')}`)}<i data-lucide="chevron-right" class="h-4 w-4"></i></button>`;
        // Kompletní světadíl nabídne cestu celým světem
        const trip = tripButton(pass, cover || continent.complete ? '' : continent.id);
        return frame({
            at, total: pass.pages.length, cls: `${cover ? 'pas-osobni ' : ''}${options.turn || ''}`, label: `Stránka ${at + 1} z ${pass.pages.length}: ${cover ? 'osobní stránka' : continent.name}`,
            body: cover ? coverHtml(pass, options) : missing ? missingHtml(continent) : continentHtml(page, options), foot,
            bar: `${arrow('prev', at === 0)}<span class="min-w-0 flex-1">${trip || '<span class="pas-vse">V pase máš celý svět</span>'}</span>${arrow('next', at === pass.pages.length - 1)}`
        });
    };
    // Konec cesty: nová razítka pohromadě, u nich i velké razítko za světadíl, který se právě doplnil. trip = { area, total, correct, stamps: [QID] }
    const tripCells = (pass, trip) => {
        const byId = new Map(pass.pages.flatMap(page => page.cells || []).map(cell => [cell.id, cell]));
        return trip.stamps.map(id => byId.get(id)).filter(Boolean);
    };
    const tripDone = (pass) => pass.continents.filter(continent => continent.complete && continent.doneFresh);
    const tripHtml = (pass, trip, { reduced = false } = {}) => {
        const cells = tripCells(pass, trip), done = tripDone(pass);
        const area = trip.area ? pass.continents.find(continent => continent.id === trip.area) : { ...pass, name: 'Celý svět', short: 'Celý svět', complete: pass.have === pass.total };
        const text = cells.length ? `${plural(cells.length, 'nové razítko', 'nová razítka', 'nových razítek')} z ${plural(trip.total, 'otázky', 'otázek', 'otázek')}` : 'Tentokrát bez razítka';
        const source = Passport.pageSources({ cells }).length ? '<span data-pas-source class="flex shrink-0 items-center"></span>' : '';
        const again = tripButton(pass, trip.area, true);
        return frame({
            at: 0, total: 0, label: `Konec cesty: ${text}`,
            body: `${headHtml(area.short, `${area.have} z ${area.total}`, trip.area ? ink(trip.area) : 'pas-c-svet', source)}
            ${cells.length || done.length ? `<p data-pas-konec class="pas-konec">${esc(text)}</p>${gridHtml(cells, done, { reduced, label: 'Nová razítka' })}` : `<div class="pas-prazdna"><p data-pas-konec class="pas-konec">${esc(text)}</p><p>Státy na tebe počkají.</p></div>`}`,
            foot: `<span class="pas-odkaz pas-hotovo">${area.complete ? 'Máš všechna razítka' : esc(`Chybí ještě ${plural(area.total - area.have, 'stát', 'státy', 'států')}`)}</span>`,
            bar: `<button type="button" data-pas-do-pasu class="pas-sipka pas-do-pasu">Do pasu</button>${again ? `<span class="min-w-0 flex-1">${again}</span>` : ''}`
        });
    };

    // ===== Ovladač =====
    const create = (ctx) => {
        const {
            applyProgress, dialogBackButton, goTab, holder, loadCountries, loadMapOverview, loadTopic, onSeen, PhotoSource, preparePassport, readJson, reducedMotion,
            ShareCard, shareUrl, showDialog, showToast, Sound, startPractice, touchTip, writeJson
        } = ctx;
        let page = 0;
        let missing = false;
        let countries = null;
        const load = () => Passport.parse(readJson(Passport.KEY));
        const bookNow = () => Passport.book(load(), countries);

        // Nerovnoměrný inkoust: jedna dlaždice nakreslená v paměti, maska všech razítek v aplikaci (adresa blob:, CSP ji dovoluje)
        let inkUrl = '';
        const useInk = (panel) => {
            const apply = () => { if (inkUrl && panel.isConnected) panel.style.setProperty('--pas-inkoust', `url("${inkUrl}")`); };
            if (inkUrl) { apply(); return; }
            const size = 192, canvas = document.createElement('canvas');
            canvas.width = canvas.height = size;
            const target = canvas.getContext('2d');
            if (!target || !canvas.toBlob) return;
            const image = target.createImageData(size, size);
            Razitko.inkMask(size).forEach((alpha, index) => { image.data[index * 4 + 3] = alpha; });
            target.putImageData(image, 0, 0);
            canvas.toBlob((blob) => { if (blob && !inkUrl) inkUrl = URL.createObjectURL(blob); apply(); });
        };

        // Mapa: tvary se stáhnou a převedou jednou, až když hráč pas otevře; do té doby drží plátno svou výšku (.pas-mapa)
        let shapes = null;
        const paintMap = async (overlay, pass) => {
            const canvas = overlay.querySelector('[data-pas-mapa]');
            if (!canvas) return;
            try { if (!shapes) shapes = Mapa.buildShapes(await loadMapOverview()); } catch (error) { console.error(error); return; }
            const width = canvas.clientWidth, height = canvas.clientHeight, target = canvas.getContext('2d');
            if (!canvas.isConnected || !width || !target) return;
            const ratio = Math.min(3, window.devicePixelRatio || 1);
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            target.setTransform(ratio, 0, 0, ratio, 0, 0);
            const css = getComputedStyle(canvas), color = (name) => css.getPropertyValue(name).trim();
            const inks = Object.fromEntries(Passport.CONTINENTS.map(continent => [continent.id, color(`--pas-${continent.id.toLowerCase()}`)]));
            const states = new Map(Object.values(countries).map(country => [country.name, '']));
            for (const entry of pass.pages) for (const cell of entry.cells || []) states.set(cell.name, inks[cell.continent]);
            Mapa.draw(target, shapes, { width, height, inkOf: (name) => (states.has(name) ? states.get(name) : null),
                colors: { land: color('--pas-zeme'), coast: color('--pas-pobrezi'), line: color('--pas-sit'), gap: color('--pas-mezera') } });
            canvas.dataset.pasMapa = 'hotovo';
        };

        // Vlajka se nestáhla (bez připojení): v razítku ji nahradí hvězda místo ikony rozbitého obrázku
        const dropFlag = (event) => { const flag = event.target.closest && event.target.closest('[data-pas-vlajka]'); if (flag) flag.classList.add('pas-bez-vlajky'); };
        // Okno pasu s hotovým obsahem; cells a bigs = razítka na obrazovce, nová z nich se po bouchnutí zapíšou jako viděná
        const show = (pass, html, { cells = [], bigs = [] }) => {
            const overlay = showDialog('Cestovní pas', `${html}${dialogBackButton('mt-2')}`, { onClick: click });
            const panel = overlay.firstElementChild;
            panel.classList.add('pas-okno');
            panel.addEventListener('error', dropFlag, true);
            useInk(panel);
            applyProgress(overlay);
            // „i“ v záhlaví: zdroje vlajek z Commons na stránce (photo-source.js), stát je napsaný, nic tajného
            const slot = overlay.querySelector('[data-pas-source]');
            if (slot && PhotoSource) PhotoSource.attach(slot, Passport.pageSources({ cells }), { secret: false, place: 'inline', tone: 'light' });
            paintMap(overlay, pass);
            const freshIds = cells.filter(cell => cell.fresh).map(cell => cell.id);
            const freshBig = bigs.filter(continent => continent.doneFresh).map(continent => continent.id);
            if (freshIds.length || freshBig.length) {
                writeJson(Passport.KEY, Passport.markSeen(load(), freshIds, freshBig));
                if (Sound) Sound.follow('pas-razitko');
                onSeen();
            }
            return overlay;
        };
        const render = (turn = '') => {
            const pass = bookNow();
            page = Math.max(0, Math.min(pass.pages.length - 1, page));
            const now = pass.pages[page], reduced = reducedMotion();
            const overlay = show(pass, passHtml(pass, page, { reduced, missing, turn: reduced ? '' : turn, holder: holder(), canShare: Boolean(ShareCard) && pass.have > 0 }),
                missing || now.kind === 'cover' ? {} : { cells: now.cells, bigs: now.big ? [now.continent] : [] });
            Passport.bindSwipe(overlay.querySelector('[data-pas-book]'), turnPage);
        };
        // Listování; zaměření zůstane na šipce (na krajní stránce na té druhé), ať jde listovat dál z klávesnice
        const goTo = (next, focus = true) => {
            const step = next > page ? 1 : -1;
            if (next === page) return;
            page = next;
            missing = false;
            if (Sound) Sound.play('pas-stranka');
            render(step > 0 ? 'pas-list-dal' : 'pas-list-zpet');
            if (!focus) return;
            const button = (step > 0 ? ['[data-pas-next]', '[data-pas-prev]'] : ['[data-pas-prev]', '[data-pas-next]']).map(selector => document.querySelector(selector)).find(node => node && !node.disabled);
            if (button) button.focus({ preventScroll: true });
        };
        const turnPage = (step) => { if (countries) goTo(Math.max(0, Math.min(bookNow().pages.length - 1, page + step))); };
        // Klávesy šipek, dokud je pas otevřený (jeden posluchač pro celou aplikaci)
        let keys = false;
        const listen = () => {
            if (keys) return;
            keys = true;
            document.addEventListener('keydown', (event) => {
                if (!document.querySelector('#dialog-overlay [data-pas-next]') || event.altKey || event.ctrlKey || event.metaKey) return;
                if (event.key === 'ArrowRight') { event.preventDefault(); turnPage(1); }
                if (event.key === 'ArrowLeft') { event.preventDefault(); turnPage(-1); }
            });
        };
        const prepare = async () => {
            try { ({ countries } = await preparePassport()); listen(); return true; } catch (error) { showToast('Pas se teď nepodařilo načíst. Zkus to za chvíli.'); return false; }
        };
        // Otevře se na první stránce s novým razítkem, jinak na osobní stránce nebo tam, kde hráč minule skončil. area = rovnou světadíl
        const open = async (area = null) => {
            touchTip('passport');
            if (Sound) Sound.prepare('pas');
            if (!await prepare()) return;
            const pass = bookNow();
            missing = false;
            page = area !== null ? Passport.pageOf(pass, area) : Passport.firstFreshPage(pass) || Math.min(page, pass.pages.length - 1);
            render();
        };

        // --- Vyrazit na cestu (pool.kind 'cesta') ---
        // pool = { kind, area, collection (jedinečné, ať se body dvou cest nesčítají), states: [{ id, keys }], total, done, correct, stamps: [QID] }
        let starting = false;
        const start = async (area) => {
            if (starting) return;
            starting = true;
            if (Sound) Sound.prepare('pas');
            try {
                if (!countries) countries = await loadCountries();
                const topics = await Promise.all(Passport.TOPICS.map(topicId => loadTopic(topicId)));
                const plan = Passport.tripPlan(load(), countries, Object.fromEntries(Passport.TOPICS.map((topicId, index) => [topicId, topics[index].items])), area);
                if (!plan) { showToast('Tady už máš všechna razítka'); return; }
                ctx.closeDialog();
                startPractice({ kind: 'cesta', area: plan.area, collection: `cesta-${Date.now()}`, states: plan.states, total: plan.states.length, done: 0, correct: 0, stamps: [] });
            } catch (error) { console.error(error); showToast('Cestu se teď nepodařilo připravit. Zkus to za chvíli.'); } finally { starting = false; }
        };
        // Otázka na další stát; attempt > 0 = jiná otázka na stejný stát (chudý popis, nejednoznačná otázka). Bez otázky vrací null.
        const pick = async (pool, attempt = 0) => {
            for (let entry = pool.states[pool.done]; entry; entry = pool.states[pool.done]) {
                for (const key of entry.keys.slice(attempt)) {
                    const [topicId, id] = key.split(':');
                    const topic = await loadTopic(topicId);
                    const item = topic.byId.get(id);
                    if (!item) continue;
                    // Otázka na další stát cesty: letadlo odlétá (náhradní otázka na stejný stát mlčí)
                    if (!attempt && Sound) Sound.play('pas-letadlo');
                    return { ctx: topic, item };
                }
                if (attempt) return null;
                // Stát, který v nových datech už není, se z cesty vyřadí
                pool.states.splice(pool.done, 1);
                pool.total = pool.states.length;
            }
            return null;
        };
        const note = (pool, correct, stamped) => {
            const entry = pool.states[pool.done];
            pool.done += 1;
            if (correct) pool.correct += 1;
            if (stamped && entry) pool.stamps.push(entry.id);
        };
        const areaName = (area) => { const continent = Passport.CONTINENTS.find(entry => entry.id === area); return continent ? continent.short : 'svět'; };
        const place = (pool, answered) => ({ icon: 'stamp', art: 'cestovni-pas', text: `Cesta · ${areaName(pool.area)} · ${Math.min(pool.done + (answered ? 0 : 1), pool.total)}/${pool.total}` });
        const nextLabel = (pool) => (pool.done < pool.total ? `Další stát (zbývá ${pool.total - pool.done})` : 'Zpět do pasu');
        const isOver = (pool) => pool.done >= pool.total;
        // Po poslední otázce: záložka Postup a v pasu stránka s novými razítky
        const finish = async (pool) => {
            goTab('postup');
            if (!await prepare()) return;
            const pass = bookNow(), trip = { area: pool.area, total: pool.total, correct: pool.correct, stamps: pool.stamps };
            page = Passport.pageOf(pass, pool.area);
            missing = false;
            show(pass, tripHtml(pass, trip, { reduced: reducedMotion() }), { cells: tripCells(pass, trip), bigs: tripDone(pass) });
        };
        // Odchod uprostřed cesty: pas na stránce světadílu, dosavadní razítka zůstávají
        const leave = (pool) => { goTab('postup'); open(pool.area); };

        const click = (event) => {
            const hit = (name) => event.target.closest(`[data-pas-${name}]`);
            if (hit('prev')) { turnPage(-1); return; }
            if (hit('next')) { turnPage(1); return; }
            if (hit('do-pasu')) { render(); return; }
            const go = hit('go'), trip = hit('cesta');
            if (go) { goTo(Number(go.dataset.pasGo)); return; }
            if (trip) { start(trip.dataset.pasCesta); return; }
            if (hit('chybi')) { missing = !missing; render(); const link = document.querySelector('#dialog-overlay [data-pas-chybi]'); if (link) link.focus({ preventScroll: true }); return; }
            if (hit('share') && ShareCard && countries) ShareCard.shareText({ text: `${Passport.shareText(bookNow())}\n${shareUrl()}` }, { toast: showToast, copied: 'Pas je zkopírovaný ve schránce' });
        };
        return { open, trip: { start, pick, note, place, nextLabel, isOver, finish, leave } };
    };

    return { EMPTY_PAGE, mrz, passHtml, tripHtml, tripCells, create };
});
