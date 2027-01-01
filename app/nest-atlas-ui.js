// Hnízdo: Atlas vajec (docs/sovicka/94-atlas-vajec.md), část ovladače nest-ui.js. Přírodovědná sbírka v kožených deskách jako alba
// karet: listy, kroužky, otočení listu, záložky a mosazné knoflíky jsou společné s pořadačem (nest-binder.js), místo kapes jsou
// v listu hluboká okénka vystlaná podle vzácnosti (mech, hnízdo z trávy, samet) a v nich vejce s ručně psaným štítkem.
// Atlas je jedna kniha: titulní list, běžná, vzácná a super vzácná vejce, záložky jsou jen rozdělovníky. Co je objevené, počítá
// Nest.eggAtlas ze stavu (nest-realvejce.js), nic se neukládá. Klepnutí na vejce otočí list na velké vejce s údaji, odkud jde
// listovat na další; Zpět (i systémové) se vrátí na stránku s tím vejcem (nest-zpet-ui.js).
// Neobjevené vejce je jen otisk ve výstelce a krátký popis vzhledu: jméno druhu ani jméno vejce se nikde nepíše (ani v aria-label),
// druh je jen v cestě obrázku. Žádné inline styly (CSP): rozměry a polohy přes style.setProperty. Okno se vejde bez posouvání.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestAtlasUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Oddíly atlasu podle vzácnosti (Nest.eggAtlas parts): jméno, kůže záložky, výstelka okének
    const PARTS = {
        bezne: { tab: 'Běžná', name: 'Běžná vejce', color: 'zelena', lining: 'mech' },
        vzacne: { tab: 'Vzácná', name: 'Vzácná vejce', color: 'modra', lining: 'trava' },
        super: { tab: 'Super vzácná', name: 'Super vzácná vejce', color: 'svestkova', lining: 'samet' },
        // Božská vejce za splněný cíl (oddíl 180)
        bozske: { tab: 'Božská', name: 'Božská vejce', color: 'vinova', lining: 'samet' }
    };
    // Vejce s vlastním jménem a vzhledem (ne přírodní vejce druhu)
    const special = (x) => x.tier === 'super' || x.tier === 'bozske';
    const COLOR = 'medova';
    // Kdy se sváteční vejce objevuje (EGG_SHAPES season); nové období bez věty dostane obecnou
    const SEASONS = {
        vanoce: 'Objevuje se jen o Vánocích.', velikonoce: 'Objevuje se jen o Velikonocích.', halloween: 'Objevuje se jen kolem Halloweenu.',
        novyrok: 'Dává se za 8 správných odpovědí v Půlnoční výzvě, silvestrovském kvízu. Jinde se získat nedá.'
    };
    const seasonText = (season) => (season ? SEASONS[season] || 'Objevuje se jen ve svátečním období.' : '');
    // Okénka na listu: 2 × 3 na výšku, na širokém okně 3 × 2, na hodně nízkém jedna řada. Okraje listu jako v pořadači (PAD).
    const GAP = 8;
    const PAGE_MAX = 470;
    // Kolem listu zůstává vidět kůže desek s prošitím
    const EDGE = { x: 10, y: 10 };
    // Na nízkém listu (telefon na šířku) je velké vejce vlevo a popis vpravo
    const SIDE = 300;
    const layout = (w, h, pad) => {
        const cols = h < 250 || w > h * 1.15 ? 3 : 2;
        const rows = h < 250 ? 1 : cols === 3 ? 2 : 3;
        const pageW = Math.round(Math.min(w - EDGE.x, PAGE_MAX));
        const pageH = Math.round(h - EDGE.y);
        return {
            cols, rows, per: cols * rows, pageW, pageH,
            cellW: Math.floor((pageW - pad.l - pad.r - (cols - 1) * GAP) / cols), cellH: Math.floor((pageH - pad.t - pad.b - (rows - 1) * GAP) / rows)
        };
    };
    // Listy atlasu: každý oddíl začíná na novém listu. { part, items: [pořadí vejce v atlasu], no: list v oddílu, full: celý objevený }
    const sheets = (atlas, per) => {
        let start = 0;
        return atlas.parts.flatMap(part => {
            const from = start;
            start += part.list.length;
            return Array.from({ length: Math.ceil(part.list.length / per) }, (_, no) => {
                const list = part.list.slice(no * per, (no + 1) * per);
                return { part: part.id, no, items: list.map((x, i) => from + no * per + i), full: list.every(x => x.got) };
            });
        });
    };
    // Délka vejce v cm z údaje v tabulce: „7,3 × 5,2 cm“ → 7,3 (délka), „3,9 až 4,4 cm“ → střed, „asi 3,4 cm“ → 3,4; bez údaje 0
    const cmOf = (text) => {
        const nums = (String(text || '').match(/\d+(?:,\d+)?/g) || []).map(n => Number(n.replace(',', '.')));
        if (!nums.length) return 0;
        return / až /.test(text) && nums.length > 1 ? (nums[0] + nums[1]) / 2 : nums[0];
    };
    // Velikost vejce v okénku (podíl největší výšky): podle skutečné délky, stlačená (kolibřík 1,3 cm až kivi 13 cm), jinak podle obrázku
    const CM = [1.2, 13.2];
    const SMALL = 0.62;
    const sizeOf = (cm, box) => {
        const t = cm ? Math.log(cm / CM[0]) / Math.log(CM[1] / CM[0]) : ((box[3] - box[1]) / 408 - 0.6) / 0.4;
        return SMALL + (1 - SMALL) * Math.min(1, Math.max(0, t));
    };
    // Kreslený obrys přírodních vajec i s okrajem masky (px v rámu 512): v atlasu se ořízne, super vzácným vejcím jen okraj masky
    const TRIM = 11;
    // Krátká nápověda na štítek: části popisu do 36 znaků. Delší první část se zkrátí před spojkou nebo předložkou, z další části se
    // vezmou aspoň dvě vlastnosti před přirovnáním („hladké a lesklé“). Přídavné jméno bez podstatného na konci nezůstane („bílé s hnědými“ → „bílé“).
    const HINT = 36;
    const CUTS = [' jako ', ' se ', ' s ', ' v ', ' a ', ' od ', ' bez ', ' z '];
    const DANGLING = / (?:s|se|v|od|bez|z) [^ ]+(?:ými|ími|ým|ím|ém|ých|ích)$/;
    const shortHint = (text) => {
        const [first, ...rest] = String(text || '').split(/[.:]/)[0].split(', ');
        let out = first;
        for (const more of rest) {
            const fit = [more, ...(/ a .* jako /.test(more) ? [more.split(' jako ')[0]] : [])].find(x => `${out}, ${x}`.length <= HINT);
            if (fit) out = `${out}, ${fit}`;
            if (fit !== more) break;
        }
        while (out.length > HINT) {
            const cut = Math.max(...CUTS.map(w => out.lastIndexOf(w)));
            if (cut < 6) break;
            out = out.slice(0, cut);
        }
        return out.length < first.length || rest.length ? out.replace(DANGLING, '') : out;
    };
    const longDay = (day) => { const [y, m, d] = String(day).split('-').map(Number); return `${d}. ${m}. ${y}`; };

    const api = { PARTS, COLOR, SEASONS, seasonText, layout, sheets, cmOf, sizeOf, shortHint, longDay, GAP };
    const create = (ctx) => {
        const { Binder, boxOf, bozske, calm, deps, dialog, esc, img, load, Nest, openAlbum, step, tint } = ctx;
        const doc = root.document;
        const artOf = (x) => `${Nest.ART}/vejce-${x.art}.webp`;
        const nameOf = (x) => x.name || Nest.SPECIES[x.who].name;
        // Božské vejce: cíl a kolik z něj je splněno (Nest.divineGoals), vzhled vejce se předem neříká
        const goalOf = (x) => Nest.divineGoals(load()).find(g => g.id === x.id);
        const goalText = (x) => { const g = goalOf(x); return `${g.goal} Splněno ${g.have} z ${g.need}.`; };
        // Nápověda neobjeveného vejce: u super vzácného celý popis (hra ho píše i u vejce v hnízdě), u přírodního jen barva a tvar,
        // protože jeho celý popis může prozradit skupinu („protáhlejší než u jiných sov“)
        // Novoroční vejce uvidí hráč až při předání (Půlnoční výzva), do té doby jen kde se dá získat
        const clue = (x) => (x.season === 'novyrok' ? '' : x.divine ? goalText(x) : x.tier === 'super' ? x.hint : `${shortHint(x.hint)}.`);
        const say = (x) => (x.got ? `Vejce: ${nameOf(x)}` : `${x.divine ? 'Božské vejce, které ještě nemáš.' : 'Neobjevené vejce.'} ${clue(x) || seasonText(x.season)}`);

        // ----- Okénko: výstelka, vejce (nebo jeho otisk) a stín. Rozměry doplní place() podle skutečné velikosti okénka. -----
        const eggHtml = (x) => {
            const src = artOf(x);
            const cm = x.got ? cmOf(x.d) : 0;
            const box = boxOf(src);
            // U neobjeveného se velikost bere jen z obrázku (podle skutečné velikosti by šel druh odhadnout)
            const attrs = `data-at-egg data-at-trim="${special(x) ? 3 : TRIM}" data-at-box="${box.join(',')}" data-at-size="${sizeOf(cm, box).toFixed(3)}"${cm ? ` data-at-cm="${cm}"` : ''}`;
            const mask = esc(Nest.maskArt(src));
            if (!x.got) return `<span ${attrs} class="hn-at-egg hn-at-print"><span class="hn-cut hn-at-dent" data-cut="${mask}"></span><span class="hn-at-ask">?</span></span>`;
            return `<span ${attrs} class="hn-at-egg"><span class="hn-at-rock"><span class="hn-cut hn-at-shell" data-cut="${mask}">${img(src, 'hn-at-img')}<i class="hn-at-glint"></i></span></span></span>`;
        };
        const trayHtml = (x, lining, big = false, extra = '') => `<span class="hn-at-tray hn-at-${lining}${big ? ' hn-at-big' : ''}" data-at-tray aria-hidden="true">${x ? eggHtml(x) : ''}${x && x.got ? '<span class="hn-at-front"></span>' : ''}${extra}</span>`;
        const cellHtml = (x, index) => {
            const { lining } = PARTS[x.tier];
            const label = x.got
                ? `<span class="hn-at-name" data-at-fit="12">${esc(nameOf(x))}</span><span class="hn-at-note" data-at-fit="10">${esc(x.d || (x.who ? Nest.SPECIES[x.who].name : 'Kdo je uvnitř?'))}</span>`
                : `<span class="hn-at-hint" data-at-fit="12">${x.divine ? `Splněno ${goalOf(x).have} z ${goalOf(x).need}` : esc(shortHint(x.hint))}</span>`;
            return `<button type="button" data-atlas-egg="${index}" data-atlas-got="${x.got ? 1 : 0}" aria-label="${esc(say(x))}" class="hn-at-cell${x.got ? '' : ' hn-at-closed'}${x.legend ? ' hn-at-legend' : ''}">
                ${trayHtml(x, lining)}
                <span class="hn-at-label" aria-hidden="true">${label}</span>
            </button>`;
        };
        const HOLES = '<span class="hn-binder-holes" aria-hidden="true"><i></i><i></i><i></i></span>';
        const pageNo = (n) => `<span class="hn-page-no" aria-hidden="true">${n}</span>`;
        const SEAL = `<span class="hn-at-seal" aria-hidden="true">${img(`${Nest.ART}/burza-pecet.webp`, 'h-full w-full object-contain')}${[1, 2, 3, 4, 5].map(n => `<i class="hn-at-spark hn-at-spark-${n}">✦</i>`).join('')}</span>`;
        const coverOf = (atlas) => ({ title: 'Atlas vajec', sub: 'Hnízdo · sbírka vajec', note: `Objeveno ${atlas.have} z ${atlas.total}`, color: COLOR });
        const sheetHtml = (atlas, all, list, page, lay) => {
            if (page < 0) return `<div data-binder-page="-1" class="hn-binder-page hn-binder-title" role="group" aria-label="Titulní list">${HOLES}${Binder.titleHtml(coverOf(atlas))}</div>`;
            const sheet = list[page];
            const { lining, name } = PARTS[sheet.part];
            const empty = Array.from({ length: lay.per - sheet.items.length }, () => '<span class="hn-at-cell hn-at-empty" aria-hidden="true"></span>').join('');
            return `<div data-binder-page="${page}" data-atlas-part="${sheet.part}"${sheet.full ? ' data-atlas-full' : ''} class="hn-binder-page hn-at-page" role="group" aria-label="${esc(`${name}, strana ${page + 1}${sheet.full ? ', celá objevená' : ''}`)}">
                ${HOLES}${sheet.items.map(i => cellHtml(all[i], i)).join('')}${empty}${sheet.full ? SEAL : ''}${pageNo(page + 1)}
            </div>`;
        };

        // ----- Velké vejce s údaji -----
        // Pravítko u vejce: dílky po centimetru podle délky vejce na obrázku (číslice doplní place())
        const RULER = '<span class="hn-at-ruler" data-at-ruler></span>';
        const row = (label, value) => `<div class="hn-at-row"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
        const detailText = (x) => {
            const species = x.who ? Nest.SPECIES[x.who] : null;
            const latin = x.who && Nest.LATIN[x.who] ? `<p class="hn-at-latin" lang="la">${esc(Nest.LATIN[x.who])}</p>` : '';
            const text = (value) => (value ? `<p class="hn-at-text">${esc(value)}</p>` : '');
            const how = [seasonText(x.season), x.legend ? 'Legendární vejce. Padá jen velmi vzácně.' : ''].filter(Boolean).join(' ');
            if (!x.got && x.divine) return `<p class="hn-at-title hn-at-title-closed">Božské vejce</p>${bozske.goalHtml(goalOf(x))}`;
            if (!x.got) {
                return `<p class="hn-at-title hn-at-title-closed">Zatím neobjevené</p>${text(clue(x))}${text(how)}
                    <p class="hn-at-text hn-at-soft">${x.tier === 'super' ? 'Objeví se, až takové vejce získáš.' : 'Objeví se, až se ti z takového vejce někdo vylíhne.'}</p>`;
            }
            if (!special(x)) {
                return `<p class="hn-at-title" data-at-fit="17">${esc(species.name)}</p>${latin}${text(x.hint)}
                    <dl class="hn-at-rows">${row('Velikost', x.d)}${row('Snůška', x.n)}${x.i ? row(Nest.isReptileSp(x.id) || Nest.isBugSp(x.id) || Nest.isFishSp(x.id) ? 'Líhnutí' : 'Sezení', x.i) : ''}</dl>${text(x.fact)}`;
            }
            return `<p class="hn-at-title" data-at-fit="17">${esc(x.name)}</p>${text(x.hint)}${text(how)}
                ${species ? `<dl class="hn-at-rows">${row('Vylíhne se', species.name)}${latin ? row('Latinsky', Nest.LATIN[x.who]) : ''}</dl>${text(species.fact)}` : '<p class="hn-at-text hn-at-soft">Kdo je uvnitř, ukáže až vylíhnutí.</p>'}`;
        };
        const detailHtml = (x, index) => {
            const { lining } = PARTS[x.tier];
            const portrait = x.who ? `<span class="hn-at-portrait">${img(Nest.owlArt(x.who, 5), 'h-full w-full object-contain')}</span>` : '';
            const day = x.got ? `<span class="hn-at-day">${esc(longDay(x.got))}</span>` : '';
            return `<div data-binder-page="${index}" data-atlas-detail="${index}" data-atlas-got="${x.got ? 1 : 0}" class="hn-binder-page hn-at-sheet" role="group" aria-label="${esc(say(x))}">
                ${HOLES}
                <div class="hn-at-stage${x.legend ? ' hn-at-legend' : ''}">${trayHtml(x, lining, true, x.got && x.d ? RULER : '')}${x.got ? `<button type="button" data-atlas-rock class="hn-at-touch" aria-label="Zakolébat vejcem"></button>` : ''}${portrait}${day}</div>
                <div class="hn-at-card" data-at-card>${detailText(x)}</div>
            </div>`;
        };

        // ----- Rozměry po vložení do okna -----
        // Výstelka se posune tak, aby její důlek ležel přesně pod vejcem, vejce dostane velikost a střed; písmo štítku se zmenší, dokud se nevejde
        const px = (el, name, value) => el.style.setProperty(name, `${Math.round(value * 10) / 10}px`);
        const fitText = (el) => {
            const min = Number(el.dataset.atFit);
            el.style.removeProperty('font-size');
            let size = parseFloat(root.getComputedStyle(el).fontSize);
            // Jednořádkové jméno hlídá šířku, nápověda na dva řádky výšku (háčky přesahují řádek, proto ne obojí)
            const wide = () => (el.classList.contains('hn-at-hint') ? el.scrollHeight > el.clientHeight + 2 : el.scrollWidth > el.clientWidth + 0.5);
            while (size > min && wide()) { size -= 0.5; px(el, 'font-size', size); }
        };
        const place = (el) => {
            // Nejdřív písmo: štítek a popis pod vejcem určují, kolik místa na okénko zbude
            el.querySelectorAll('[data-at-fit]').forEach(fitText);
            el.querySelectorAll('[data-at-tray]').forEach(tray => {
                const w = tray.clientWidth;
                const h = tray.clientHeight;
                const big = tray.classList.contains('hn-at-big');
                const label = big ? null : tray.parentElement.querySelector('.hn-at-label');
                const free = h - (label ? label.offsetHeight + 3 : 0);
                const cx = w / 2;
                const cy = free / 2 + (big ? 0 : 1);
                // Důlek je uprostřed obrázku výstelky; obrázek pokryje celé okénko i při posunutém středu
                const cover = 2 * Math.max(cx, w - cx, cy, h - cy);
                px(tray, '--at-s', cover);
                px(tray, '--at-x', cx - cover / 2);
                px(tray, '--at-y', cy - cover / 2);
                const egg = tray.querySelector('[data-at-egg]');
                if (!egg) return;
                const [x0, y0, x1, y1] = egg.dataset.atBox.split(',').map(Number);
                const share = Number(egg.dataset.atSize);
                // Na velkém obrázku je každé vejce skoro přes celé okénko (velikost ukazuje pravítko)
                const top = Math.min(free * (big ? 0.84 : 0.9), (w * (big ? 0.54 : 0.62)) * (y1 - y0) / (x1 - x0));
                const eggH = top * (big ? 0.85 + 0.15 * share : share);
                const frame = eggH * 512 / (y1 - y0);
                px(egg, 'width', frame);
                px(egg, 'height', frame);
                px(egg, 'left', cx - frame * (x0 + x1) / 1024);
                px(egg, 'top', cy - frame * (y0 + y1) / 1024);
                px(tray, '--at-low', cy + eggH / 2);
                // Ořez skořápky o kousek dovnitř: přírodní vejce tak ztratí kreslený obrys a leží v okénku jako skutečné
                const shell = egg.querySelector('.hn-at-shell');
                if (shell) {
                    const trim = Number(egg.dataset.atTrim);
                    const mx = 1 - 2 * trim / (x1 - x0);
                    const my = 1 - 2 * trim / (y1 - y0);
                    for (const pre of ['-webkit-', '']) {
                        shell.style.setProperty(`${pre}mask-size`, `${(frame * mx).toFixed(1)}px ${(frame * my).toFixed(1)}px`);
                        shell.style.setProperty(`${pre}mask-position`, `${(frame * (1 - mx) * (x0 + x1) / 1024).toFixed(1)}px ${(frame * (1 - my) * (y0 + y1) / 1024).toFixed(1)}px`);
                    }
                }
                px(tray, '--at-ask', eggH * 0.52);
                const ruler = tray.querySelector('[data-at-ruler]');
                const cm = Number(egg.dataset.atCm);
                if (!ruler || !cm) return;
                const unit = eggH / cm;
                const low = h - (cy + eggH / 2);
                const every = unit >= 18 ? 1 : unit >= 9 ? 2 : 5;
                px(ruler, '--at-cm', unit);
                px(ruler, '--at-fine', unit >= 40 ? unit / 10 : unit / 2);
                px(ruler, '--at-zero', low);
                ruler.innerHTML = Array.from({ length: Math.floor((h - low - 10) / unit / every) + 1 }, (_, n) => `<b>${n * every}</b>`).join('');
                [...ruler.children].forEach((b, n) => px(b, 'bottom', low + n * every * unit));
            });
        };

        // ----- Okno -----
        // Otevřená kniha: { overlay, scope, view, cover, lay, atlas, all, list, page, egg (−1 = stránky), settle }
        let cur = null;
        // Naposledy otevřená stránka (první vejce na ní), dokud běží aplikace; počet okének na listu se může mezitím změnit
        let last = 0;
        const live = () => Boolean(cur && cur.view.isConnected);
        const sized = (el) => { px(el, 'width', cur.lay.pageW); px(el, 'height', cur.lay.pageH); px(el, '--at-cell-h', cur.lay.cellH); el.style.setProperty('--at-cols', String(cur.lay.cols)); el.classList.toggle('hn-at-side', cur.lay.pageH < SIDE); return el; };
        const pageOf = (egg) => Math.max(0, cur.list.findIndex(s => s.items.includes(egg)));
        const partNow = () => (cur.egg >= 0 ? cur.all[cur.egg].tier : cur.page >= 0 ? cur.list[cur.page].part : '');
        const tabsHtml = (atlas) => `<div role="tablist" aria-label="Oddíly atlasu" class="hn-book-tabs">${atlas.parts.map(p => `<button type="button" role="tab" aria-selected="false" data-atlas-tab="${p.id}" class="hn-book-tab hn-book-${PARTS[p.id].color}"${p.have === p.total ? ` aria-label="${esc(`${PARTS[p.id].tab}, vše objevené`)}"` : ''}><span class="hn-book-tab-text" lang="cs">${esc(PARTS[p.id].tab)}</span>${p.have === p.total ? '<span class="hn-at-star" aria-hidden="true">✦</span>' : ''}</button>`).join('')}</div>`;
        const headHtml = '<p data-atlas-head class="hn-book-count hn-at-head">&nbsp;</p>';
        const GRID_BTN = '<button type="button" data-atlas-grid aria-label="Zpět na stránku atlasu" class="hn-binder-arrow hidden h-11 w-11 shrink-0 items-center justify-center rounded-full"><i data-lucide="layout-grid" class="h-5 w-5"></i></button>';
        // Popisky kolem listu: počítadlo oddílu, vybraná záložka, strana a knoflíky
        const label = () => {
            const { scope, atlas, all, list, page, egg } = cur;
            const now = partNow();
            const part = atlas.parts.find(p => p.id === now);
            scope.querySelector('[data-atlas-head]').innerHTML = part
                ? `${esc(PARTS[now].name)}: objeveno <b class="tabular-nums">${part.have}</b> z ${part.total} · celkem <b class="tabular-nums">${atlas.have}</b> z ${atlas.total}`
                : `Objeveno <b class="tabular-nums">${atlas.have}</b> z ${atlas.total} vajec`;
            scope.querySelectorAll('[data-atlas-tab]').forEach(tab => {
                const on = tab.dataset.atlasTab === now;
                tab.classList.toggle('hn-book-tab-on', on);
                tab.setAttribute('aria-selected', String(on));
            });
            const at = egg >= 0 ? egg : page;
            const last = egg >= 0 ? all.length - 1 : list.length - 1;
            scope.querySelector('[data-binder-page-no]').textContent = egg >= 0 ? `Vejce ${egg + 1} z ${all.length}` : page < 0 ? 'Titulní list' : `Strana ${page + 1} z ${list.length}`;
            const prev = scope.querySelector('[data-binder-prev]');
            const next = scope.querySelector('[data-binder-next]');
            prev.disabled = at <= (egg >= 0 ? 0 : -1);
            next.disabled = at >= last;
            prev.setAttribute('aria-label', egg >= 0 ? 'Předchozí vejce' : 'Předchozí list');
            next.setAttribute('aria-label', egg >= 0 ? 'Další vejce' : 'Další list');
            const grid = scope.querySelector('[data-atlas-grid]');
            grid.classList.toggle('hidden', egg < 0);
            grid.classList.toggle('flex', egg >= 0);
            scope.dataset.binderPage = String(page);
            scope.dataset.binderPages = String(list.length);
            scope.dataset.binderLayout = `${cur.lay.cols}x${cur.lay.rows}`;
        };
        const measure = () => {
            const { view, cover, scope, overlay } = cur;
            view.style.setProperty('height', '');
            const panel = overlay.firstElementChild;
            const over = panel.scrollHeight - panel.clientHeight;
            const h = Math.max(150, view.clientHeight - Math.max(0, over));
            px(view, 'height', h);
            const lay = layout(view.clientWidth, h, Binder.PAD);
            const changed = !cur.lay || ['cols', 'pageW', 'pageH'].some(k => lay[k] !== cur.lay[k]);
            cur.lay = lay;
            Binder.placeRings(cover, view, lay.pageW, lay.pageH);
            scope.querySelector('[data-binder-rings]').dataset.ready = '1';
            return changed;
        };
        // Vykreslí list (stránku, nebo velké vejce) a otočí na něj; dir 0 = bez otočení
        const show = (dir = 0) => {
            const { view, atlas, all, list, page, egg } = cur;
            const inside = view.contains(doc.activeElement);
            if (cur.settle) cur.settle();
            const holder = doc.createElement('div');
            holder.innerHTML = egg >= 0 ? detailHtml(all[egg], egg) : sheetHtml(atlas, all, list, page, cur.lay);
            const el = sized(holder.firstElementChild);
            tint(el);
            cur.settle = Binder.turnPage(view, el, { dir, calm: calm(), size: sized });
            place(el);
            label();
            // Prvek, který držel zaměření, zmizel s listem nebo se skryl či vypnul: zaměření zůstane v knize
            const active = doc.activeElement;
            if (inside || !active || active === doc.body || active.disabled || !active.getClientRects().length) view.focus({ preventScroll: true });
            last = egg >= 0 ? egg : page >= 0 ? list[page].items[0] : 0;
            if (egg >= 0) step('atlas:vejce', () => openAtlas(all[egg].id));
            else step('atlas', () => openAtlas());
        };
        const go = (dir) => {
            if (cur.egg >= 0) {
                const to = Math.max(0, Math.min(cur.all.length - 1, cur.egg + dir));
                if (to === cur.egg) return;
                cur.egg = to;
                cur.page = pageOf(to);
            } else {
                const to = Math.max(-1, Math.min(cur.list.length - 1, cur.page + dir));
                if (to === cur.page) return;
                cur.page = to;
            }
            show(dir);
        };
        // Kam má kniha skočit: '' = stránky, oddíl = jeho první list, jinak velké vejce (druh nebo tvar)
        const jump = (what) => {
            const from = { egg: cur.egg, page: cur.page };
            if (PARTS[what]) { cur.egg = -1; cur.page = cur.list.findIndex(s => s.part === what); }
            else {
                cur.egg = what ? cur.all.findIndex(x => x.id === what) : -1;
                if (cur.egg >= 0) cur.page = pageOf(cur.egg);
            }
            if (cur.egg === from.egg && cur.page === from.page) return 0;
            return cur.egg >= 0 && from.egg < 0 ? 1 : cur.egg < 0 && from.egg >= 0 ? -1 : cur.page >= from.page ? 1 : -1;
        };
        const refocus = (egg) => { const btn = cur.view.querySelector(`[data-binder-page]:last-child [data-atlas-egg="${egg}"]`); if (btn && doc.activeElement === cur.view) btn.focus({ preventScroll: true }); };
        const onClick = (event) => {
            const hit = (sel) => event.target.closest(sel);
            if (hit('[data-atlas-albums]')) { openAlbum(); return; }
            if (!live()) return;
            if (hit('[data-binder-prev]')) { go(-1); return; }
            if (hit('[data-binder-next]')) { go(1); return; }
            const tab = hit('[data-atlas-tab]');
            if (tab) { openAtlas(tab.dataset.atlasTab); return; }
            if (hit('[data-atlas-grid]')) { openAtlas(); return; }
            // Tažení prstem otočilo list: klepnutí, které po něm přijde, se nepočítá
            if (Date.now() - cur.swiped < 350) return;
            const egg = hit('[data-atlas-egg]');
            if (egg) { openAtlas(cur.all[Number(egg.dataset.atlasEgg)].id); return; }
            const touch = hit('[data-atlas-rock]');
            if (!touch) return;
            const rock = touch.parentElement.querySelector('.hn-at-rock');
            rock.classList.remove('hn-at-rocking');
            void rock.offsetWidth;
            rock.classList.add('hn-at-rocking');
        };
        const listen = () => {
            const { view } = cur;
            let press = null;
            view.addEventListener('pointerdown', (event) => { if (event.pointerType !== 'mouse' || event.button === 0) press = { x: event.clientX, y: event.clientY }; });
            view.addEventListener('pointercancel', () => { press = null; });
            view.addEventListener('pointerup', (event) => {
                if (!press) return;
                const dx = event.clientX - press.x;
                const dy = event.clientY - press.y;
                press = null;
                if (Math.abs(dx) > 40 && Math.abs(dx) > 1.3 * Math.abs(dy)) { cur.swiped = Date.now(); go(dx < 0 ? 1 : -1); }
            });
            const mine = () => cur && cur.view === view && view.isConnected;
            const key = (event) => {
                if (!mine()) { doc.removeEventListener('keydown', key, true); return; }
                if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); go(1); }
                if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); go(-1); }
            };
            doc.addEventListener('keydown', key, true);
            let wait = 0;
            const resize = () => {
                if (!mine()) { root.removeEventListener('resize', resize); return; }
                root.clearTimeout(wait);
                wait = root.setTimeout(() => { if (mine() && measure()) { relist(); show(0); } }, 150);
            };
            root.addEventListener('resize', resize);
            // Ruční písmo štítků se stáhne až při prvním otevření: po načtení se štítky přeměří
            if (doc.fonts && doc.fonts.load) doc.fonts.load("700 17px 'Atlas Ruka'", 'Příští').then(() => { if (mine()) place(view.querySelector('[data-binder-page]:last-child')); }, () => {});
        };
        // Přepočítá listy (jiný počet okének po otočení telefonu) a zůstane u prvního vejce dosavadní stránky
        const relist = () => {
            const first = cur.list && cur.page >= 0 ? cur.list[cur.page].items[0] : -1;
            cur.list = sheets(cur.atlas, cur.lay.per);
            if (first >= 0) cur.page = pageOf(cur.egg >= 0 ? cur.egg : first);
            cur.page = Math.min(cur.page, cur.list.length - 1);
        };
        // Otevře atlas: what = '' (naposledy otevřená stránka), vzácnost (bezne, vzacne, super), nebo druh či tvar vejce (velké vejce).
        // V otevřeném atlasu jen otočí list, okno se nekreslí znovu.
        const openAtlas = (what = '') => {
            const atlas = Nest.eggAtlas(load());
            if (live()) {
                const egg = cur.egg;
                const dir = jump(what);
                if (!dir) return;
                show(dir);
                if (egg >= 0 && cur.egg < 0) refocus(egg);
                return;
            }
            const back = `<button type="button" data-atlas-albums class="hn-book-styles flex min-h-[2.5rem] items-center gap-1 rounded-full px-2.5 text-[12px] font-black"><i data-lucide="book-open" class="h-4 w-4 shrink-0"></i><span>Alba karet</span></button>`;
            const overlay = dialog('Atlas vajec', `<div data-atlas class="hn-book-root flex min-h-0 flex-1 flex-col">${Binder.shellHtml({ kind: 'atlas', count: atlas.total, head: headHtml, tabs: tabsHtml(atlas), menu: GRID_BTN, cover: coverOf(atlas), label: 'Atlas vajec, listuj šipkami nebo tažením prstem.' })}</div>`, onClick, back, ['atlas', () => openAtlas()]);
            if (!overlay || !overlay.firstElementChild) return;
            overlay.firstElementChild.classList.add('hn-book-panel');
            const scope = overlay.querySelector('[data-binder="atlas"]');
            const view = scope.querySelector('[data-binder-view]');
            cur = { overlay, scope, view, cover: view.parentElement, atlas, all: atlas.parts.flatMap(p => p.list), lay: null, list: null, page: 0, egg: -1, settle: null, swiped: 0 };
            measure();
            relist();
            cur.page = pageOf(last);
            if (what) jump(what);
            listen();
            show(0);
        };
        // sheetHtml a detailHtml jsou bez DOM (tests/nest-atlas.test.js)
        return { openAtlas, sheetHtml, detailHtml };
    };
    api.create = create;
    return api;
});
