// Hádej, kde jsem: výsledek po dohrání (přání uživatele 24. 12. 2026) – okno Mapa tipů a sdílení hádanky dne.
// Mapa: podklad otázky Ukaž na mapě (svět v data/mapa.json, Mercatorovo zobrazení, question-map.js frameOf), očíslované tipy v pořadí
// a zelený špendlík hledaného místa. Směr spojnice na mapě je stejný jako šipka na štítku tipu (hadej-kde-mapa.js), přes datovou
// hranici proto mapa pokračuje druhým okrajem. Výřez se přizpůsobí tipům, čísla blízko sebe se rozestoupí s čárkou ke svému místu.
// Sdílení: název hry, datum, počet tipů a řádek vzdáleností se šipkami, bez jmen míst a vzdálenosti jen v pásmech (přesné vzdálenosti by
// místo prozradily, viz docs/sovicka/111-hadej-kde-revize.md). Testy: tests/hadej-kde-vysledek.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const load = (file, name) => (isNode ? require(file) : root[name]);
    const api = factory(load('./hadej-kde.js', 'MudrlantHadejKde'), load('./hadej-kde-mapa.js', 'MudrlantHadejKdeMapa'), load('./hadej.js', 'MudrlantHadej'), load('./question-map.js', 'MudrlantMapQuestion'));
    if (isNode) module.exports = api;
    else root.MudrlantHadejKdeVysledekUi = api;
})(typeof self !== 'undefined' ? self : this, (Kde, Mapa, H, MapQuestion) => {
    'use strict';
    const NBSP = '\u00a0';
    const MAP_URL = 'data/mapa.json';
    const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

    // --- Body na mapě ---
    // Tipy s polohou v pořadí, v jakém padly (číslo = pořadí mezi všemi tipy); napsaná oblast polohu nemá, je jen v popisu
    const tipsOf = (round, list, data) => list.filter(entry => !entry.right).map((entry, index) => {
        const item = entry.q ? Kde.dataOf(round, data).byQ.get(entry.q) : null;
        return { ...entry, no: index + 1, la: item ? item.la : null, lo: item ? item.lo : null };
    });
    const onMap = (tip) => Number.isFinite(tip.la) && Number.isFinite(tip.lo);
    const hasMap = (round, list, data) => Boolean(MapQuestion) && tipsOf(round, list, data).some(onMap);

    // --- Výřez ---
    // Obrázek mapy v bodech (na telefonu zhruba pixely) a okraje, ať se vejdou čísla i špendlík
    const SIZE = { width: 300, height: 240 };
    const PAD = { x: 26, top: 40, bottom: 22 };
    // Nejmenší výřez ve stupních délky na šířku (u rovníku asi 2 km). Obrysy z mapy světa jsou podrobné jen do DETAIL stupňů: tipy
    // ještě blíž u sebe se kreslí na čistém podkladu s kruhy vzdálenosti kolem hledaného místa (pobřeží by leželo o kilometry vedle)
    const MIN_LON = 0.02;
    const DETAIL = 1.2;
    // Poloha v jednotkách mapy; tip na té straně od místa, kam ukazuje šipka (přes datovou hranici i mimo okraj mapy)
    const spots = (secret, tips) => {
        const frame = MapQuestion.frameOf('svet');
        const perLon = frame.width / 360;
        const [sx, sy] = frame.toMap(secret.la, secret.lo);
        return {
            frame, target: { x: sx, y: sy },
            tips: tips.filter(onMap).map(tip => ({ ...tip, x: sx - Mapa.lonStep(tip.lo, secret.lo) * perLon, y: frame.toMap(tip.la, tip.lo)[1] }))
        };
    };
    const viewOf = (secret, tips, size = SIZE) => {
        const { frame, target, tips: list } = spots(secret, tips);
        const xs = [target.x, ...list.map(tip => tip.x)], ys = [target.y, ...list.map(tip => tip.y)];
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const fit = Math.min((size.width - 2 * PAD.x) / Math.max(1e-6, x1 - x0), (size.height - PAD.top - PAD.bottom) / Math.max(1e-6, y1 - y0));
        const scale = Math.min(fit, size.width / (frame.width / 360 * MIN_LON));
        // Střed výřezu: uprostřed mezi krajními body, svisle s místem na špendlík; celý svět nevyjede nad mapu ani pod ni
        const cx = (x0 + x1) / 2;
        let cy = (y0 + y1) / 2 - (PAD.top - PAD.bottom) / 2 / scale;
        const half = size.height / 2 / scale;
        if (2 * half >= frame.height) cy = frame.height / 2;
        else cy = Math.max(half, Math.min(frame.height - half, cy));
        // Místa u pólu (mapa tam nemá pevninu) zůstanou ve výřezu
        if ((y0 - cy) * scale + size.height / 2 < PAD.top || (y1 - cy) * scale + size.height / 2 > size.height - PAD.bottom) cy = (y0 + y1) / 2 - (PAD.top - PAD.bottom) / 2 / scale;
        const place = ({ x, y }) => ({ x: (x - cx) * scale + size.width / 2, y: (y - cy) * scale + size.height / 2 });
        const left = cx - size.width / 2 / scale, right = cx + size.width / 2 / scale;
        const copies = [];
        for (let k = Math.floor(left / frame.width); k <= Math.floor(right / frame.width); k++) copies.push(k * frame.width);
        return {
            size, scale, plan: size.width / scale / (frame.width / 360) < DETAIL, dx: size.width / 2 - cx * scale, dy: size.height / 2 - cy * scale, copies,
            target: place(target), tips: list.map(tip => ({ ...tip, ...place(tip) }))
        };
    };

    // --- Čísla tipů, která se nepřekrývají ---
    const BADGE = 9.5;
    const PIN = { r: 11, up: 17 };
    // Každé číslo na svém místě, nebo na nejbližším volném místě kolem něj (s čárkou k místu tipu); špendlík má přednost
    const layout = (view) => {
        const taken = [{ x: view.target.x, y: view.target.y - PIN.up, r: PIN.r }, { x: view.target.x, y: view.target.y - 4, r: 5 }];
        const free = (x, y) => x >= BADGE + 1 && x <= view.size.width - BADGE - 1 && y >= BADGE + 1 && y <= view.size.height - BADGE - 1
            && taken.every(other => Math.hypot(other.x - x, other.y - y) >= other.r + BADGE + 1);
        const tips = view.tips.map(tip => {
            let spot = null;
            for (let ring = 0; !spot && ring <= 14; ring++) {
                const steps = ring ? 8 + ring * 4 : 1;
                for (let k = 0; k < steps && !spot; k++) {
                    const turn = 2 * Math.PI * (k / steps + (tip.no % 4) / 16);
                    const x = tip.x + Math.sin(turn) * ring * 7, y = tip.y - Math.cos(turn) * ring * 7;
                    if (free(x, y)) spot = { x, y };
                }
            }
            const at = spot || { x: tip.x, y: tip.y };
            taken.push({ ...at, r: BADGE });
            return { ...tip, bx: at.x, by: at.y, moved: Math.hypot(at.x - tip.x, at.y - tip.y) > 1 };
        });
        return { ...view, tips };
    };

    // --- Kreslení ---
    // Vrstvy a barvy jako otázka Ukaž na mapě (question-map.js LAYERS)
    const LAYERS = [
        ['land', 'fill-amber-50 stroke-slate-400 dark:fill-slate-600 dark:stroke-slate-400', 0.7],
        ['seam', 'fill-amber-50 dark:fill-slate-600', 0],
        ['seamCoast', 'fill-none stroke-slate-400 dark:stroke-slate-400', 0.7],
        ['lakes', 'fill-sky-200 stroke-slate-400 dark:fill-sky-950 dark:stroke-slate-400', 0.6],
        ['borders', 'fill-none stroke-slate-400 dark:stroke-slate-400', 0.6]
    ];
    // Spojnice tipu s místem jen u menšího počtu tipů, jinak by se mapa ztratila pod čarami
    const MAX_LINES = 8;
    const n1 = (value) => String(Math.round(value * 10) / 10);
    const pinSvg = (x, y, scale = 1) => `<g data-kde-target transform="translate(${n1(x)} ${n1(y)})${scale === 1 ? '' : ` scale(${scale})`}">
            <path d="M0 0C-2.4-7-11-11.5-11-19.5a11 11 0 1 1 22 0C11-11.5 2.4-7 0 0z" stroke-width="2" class="fill-emerald-600 stroke-white dark:stroke-slate-900"></path>
            <path d="M0-26.2l2 4.2 4.6.6-3.4 3.2.9 4.6L0-15.9l-4.1 2.3.9-4.6-3.4-3.2 4.6-.6z" class="fill-white"></path>
        </g>`;
    const badgeSvg = (tip) => `${tip.moved ? `<path d="M${n1(tip.x)} ${n1(tip.y)}L${n1(tip.bx)} ${n1(tip.by)}" stroke-width="1.6" class="fill-none stroke-brand-800 dark:stroke-white"></path>` : ''}
        <circle cx="${n1(tip.x)}" cy="${n1(tip.y)}" r="2.6" class="fill-brand-800 dark:fill-white"></circle>
        <g data-kde-tip="${tip.no}" transform="translate(${n1(tip.bx)} ${n1(tip.by)})">
            <circle r="${BADGE}" stroke-width="1.6" class="fill-brand-700 stroke-white dark:stroke-slate-900"></circle>
            <text y="4" text-anchor="middle" class="fill-white text-[11px] font-black">${tip.no}</text>
        </g>`;
    // Kruhy vzdálenosti kolem hledaného místa: 1, 2 nebo 5 × mocnina deseti km (nebo metrů), dva až čtyři kruhy ve výřezu
    const ringsSvg = (view, secret) => {
        const pxPerKm = view.scale * MapQuestion.frameOf('svet').width / 360 / (111.32 * Math.cos(secret.la * Math.PI / 180));
        const reach = Math.min(view.size.width, view.size.height) / 2 / pxPerKm;
        const power = 10 ** Math.floor(Math.log10(reach / 2));
        const step = [5, 2, 1].map(n => n * power).find(n => n <= reach / 2) || power;
        const label = (km) => (km < 1 ? `${Math.round(km * 1000)}${NBSP}m` : `${H.num(km)}${NBSP}km`);
        // Popisky na té straně od místa (vpravo, dole, vlevo), kde je nejmíň tipů, ať přes ně nevedou čáry
        const side = [[1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => ({ dx, dy, clash: Math.max(-1, ...view.tips.map(tip => {
            const far = Math.hypot(tip.x - view.target.x, tip.y - view.target.y);
            return far < 1 ? -1 : ((tip.x - view.target.x) * dx + (tip.y - view.target.y) * dy) / far;
        })) })).sort((a, b) => a.clash - b.clash)[0];
        return Array.from({ length: Math.min(6, Math.ceil(2 * reach / step)) }, (_, k) => k + 1).map(k => {
            const r = k * step * pxPerKm, x = view.target.x + side.dx * r, y = view.target.y + side.dy * r + (side.dy ? -3 : 3.5);
            const inside = x > 16 && x < view.size.width - 16 && y > 10 && y < view.size.height - 6;
            return `<circle data-kde-kruh="${k}" cx="${n1(view.target.x)}" cy="${n1(view.target.y)}" r="${n1(r)}" stroke-width="1" class="fill-none stroke-slate-300 dark:stroke-slate-500"></circle>${inside ? `<text x="${n1(x)}" y="${n1(y)}" text-anchor="middle" stroke-width="4" paint-order="stroke" stroke-linejoin="round" class="fill-slate-600 stroke-amber-50 text-[10px] font-bold dark:fill-slate-300 dark:stroke-slate-700">${label(k * step)}</text>` : ''}`;
        }).join('');
    };
    const mapSvg = (view, regionData, secret = null) => {
        const placed = layout(view);
        const layers = LAYERS.map(([name, cls, width]) => {
            const d = regionData && regionData.layers && regionData.layers[name];
            return d ? `<path d="${esc(d)}" fill-rule="evenodd" vector-effect="non-scaling-stroke" stroke-linejoin="round"${width ? ` stroke-width="${width}"` : ''} class="${cls}"></path>` : '';
        }).join('');
        const marks = (lines) => `${lines}${placed.tips.map(badgeSvg).join('')}${pinSvg(placed.target.x, placed.target.y)}`;
        const shift = (x) => `translate(${Math.round(view.dx * 100) / 100 + Math.round(x * view.scale * 100) / 100} ${Math.round(view.dy * 100) / 100}) scale(${view.scale.toPrecision(6)})`;
        const [first, ...rest] = view.copies;
        const lines = placed.tips.length <= MAX_LINES ? placed.tips.map(tip => `<path data-kde-line="${tip.no}" d="M${n1(tip.x)} ${n1(tip.y)}L${n1(placed.target.x)} ${n1(placed.target.y)}" stroke-width="1.3" stroke-dasharray="4 4" stroke-linecap="round" class="fill-none stroke-slate-500 dark:stroke-slate-300"></path>`).join('') : '';
        const open = `<svg viewBox="0 0 ${view.size.width} ${view.size.height}" class="block h-auto w-full select-none" aria-hidden="true" focusable="false">`;
        if (view.plan && secret) return `${open}<rect data-kde-plan width="100%" height="100%" class="fill-amber-50 dark:fill-slate-700"></rect>${ringsSvg(view, secret)}${marks(lines)}</svg>`;
        return `${open}
            <g id="kde-mapa-svet" transform="${shift(first)}">${layers}</g>
            ${rest.map(x => `<use href="#kde-mapa-svet" transform="translate(${n1((x - first) * view.scale)} 0)"></use>`).join('')}
            ${marks(lines)}
        </svg>`;
    };

    // --- Popis tipů pod mapou ---
    const INSIDE = { stat: 'uvnitř', mesto: 've městě', oblast: 'v oblasti', misto: 'leží ve mně', hranice: 'na hranici' };
    // U hádanek do 25. 12. 2026 šipka na štítku vychází z nejkratší cesty po kouli a s mapou by nesouhlasila, v okně proto není
    const tipText = (round, tip) => (tip.typed && !tip.inside ? 'na mapě není' : tip.inside ? INSIDE[tip.inside] : tip.kmText + (tip.side && Kde.rulesV4(round) ? ` ${tip.side.arrow}` : ''));
    const legendHtml = (round, tips, place) => `<ol data-kde-legenda aria-label="Tipy v pořadí" class="hadej-mapa-tipy flex flex-wrap gap-1">
            <li class="hadej-pill hadej-mapa-cil"><svg viewBox="-12 -32 24 33" class="h-4 w-3 shrink-0" aria-hidden="true" focusable="false">${pinSvg(0, 0)}</svg><b>${esc(place)}</b></li>
            ${tips.map(tip => `<li class="hadej-pill"><span class="hadej-mapa-cislo">${tip.no}</span><b>${esc(tip.name)}</b> <span class="whitespace-nowrap">${esc(tipText(round, tip))}</span></li>`).join('')}
        </ol>`;
    const altText = (tips, place) => `Mapa světa: hledané místo ${place} a ${H.plural(tips.filter(onMap).length, 'očíslovaný tip', 'očíslované tipy', 'očíslovaných tipů')}.`.replace(NBSP, ' ');
    // Obsah okna; regionData = regions.svet z data/mapa.json, null = načítá se, false = nenačetla se
    const mapHtml = (round, list, data, regionData) => {
        const tips = tipsOf(round, list, data);
        const place = round.item.n;
        const secret = Kde.dataOf(round, data).byQ.get(round.item.q) || round.item;
        const wait = regionData === false ? 'Mapa se nenačetla. Zkus to znovu s připojením.' : 'Kreslím mapu';
        return `<div data-kde-mapa class="flex flex-col gap-2.5">
            <div class="hadej-mapa relative overflow-hidden rounded-2xl border border-sky-200 bg-sky-200 dark:border-slate-700 dark:bg-sky-950"${regionData ? ` role="img" aria-label="${esc(altText(tips, place))}"` : ''}>
                ${regionData ? mapSvg(viewOf(secret, tips), regionData, secret) : `<p role="status" class="absolute inset-0 flex items-center justify-center p-4 text-center text-sm font-bold text-slate-700 dark:text-slate-200">${wait}</p>`}
            </div>
            ${legendHtml(round, tips, place)}
        </div>`;
    };

    // --- Sdílení hádanky dne ---
    // Vzdálenost jen v pásmech: podle přesných kilometrů (i zaokrouhlených na dvě číslice) jde místo ze samotného řádku dopočítat
    const SHARE_BANDS = [500, 2000, 5000];
    const SHARE_TIPS = 8;
    const shareKm = (km) => { const band = SHARE_BANDS.find(limit => km < limit); return `${band ? 'do' : 'přes'}${NBSP}${H.num(band || SHARE_BANDS[SHARE_BANDS.length - 1])}${NBSP}km`; };
    const SHARE_INSIDE = { stat: 'uvnitř', mesto: 'uvnitř', oblast: 'uvnitř', misto: 'uvnitř', hranice: 'na hranici' };
    const shareStep = (tip) => (tip.inside ? SHARE_INSIDE[tip.inside] : tip.typed ? 'mimo mapu' : `${shareKm(tip.km)}${tip.side ? `${NBSP}${tip.side.arrow}` : ''}`);
    // Dlouhá hra: jen první tipy a počet dalších (dlouhá řada místo prozrazuje víc), na konci ✅, nebo ❌
    const shareRow = (round, list) => {
        const wrong = list.filter(tip => !tip.right);
        const more = wrong.length > SHARE_TIPS ? wrong.length - SHARE_TIPS : 0;
        return [...wrong.slice(0, SHARE_TIPS).map(shareStep), ...(more ? [`a${NBSP}${H.plural(more, 'další', 'další', 'dalších')}`] : []), round.won ? '✅' : '❌'].join(', ');
    };
    const formatDay = (day) => { const [y, m, d] = String(day).split('-').map(Number); return `${d}.${NBSP}${m}.${NBSP}${y}`; };
    const shareText = ({ appName = 'Mudrlant', round, list, url = '' }) => [
        `${appName} · Hádej, kde jsem ${formatDay(round.day)}`, round.won ? Kde.guessesText(round.points) : 'tentokrát nenalezeno', shareRow(round, list), url
    ].filter(Boolean).join(' · ');
    const canShare = (round) => round.mode === 'daily' && !round.archive && round.done;

    // --- Tlačítka ve výsledku ---
    const mapButton = (round, list, data) => (hasMap(round, list, data)
        ? `<button type="button" data-action="hadej-kde-mapa" class="hadej-mapa-btn btn-3d-light"><i data-lucide="map" class="h-4 w-4 shrink-0"></i> Mapa tipů</button>` : '');
    const shareButton = (round) => (canShare(round)
        ? '<button type="button" data-action="hadej-kde-share" aria-label="Sdílet výsledek" title="Sdílet výsledek" class="btn-3d-light flex min-h-[3rem] w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="share-2" class="h-5 w-5"></i></button>' : '');

    // Ovladač: deps = loadData, showDialog, shareCard, showToast, appName, appUrl; now() → { round, list, data } zobrazeného výsledku
    // watchEdges(prvek, osa) = ztráta okraje posuvného seznamu do průhledna (hadej-kde-ui.js)
    const createController = (deps, now, watchEdges = null) => {
        let world = null;
        const openMap = async () => {
            const { round, list, data } = now();
            if (!round || !round.done || !deps.showDialog) return;
            const title = 'Mapa tipů';
            const draw = () => {
                const shown = deps.showDialog(title, mapHtml(round, list, data, world));
                if (watchEdges && shown) watchEdges(shown.querySelector('[data-kde-legenda]'), 'y');
                return shown;
            };
            const overlay = draw();
            if (world) return;
            try { world = (await deps.loadData(MAP_URL)).regions.svet; } catch (error) { world = false; }
            if (overlay && overlay.isConnected && overlay.querySelector('[data-kde-mapa]')) draw();
            if (world === false) world = null;
        };
        const share = () => {
            const { round, list } = now();
            if (!round || !canShare(round) || !deps.shareCard) return null;
            return deps.shareCard.shareText({ text: shareText({ appName: deps.appName, round, list, url: deps.appUrl ? deps.appUrl() : '' }) }, { toast: deps.showToast, copied: 'Výsledek je zkopírovaný ve schránce' });
        };
        return { actions: { 'hadej-kde-mapa': () => { openMap(); }, 'hadej-kde-share': () => { share(); } }, openMap, share };
    };

    return { SIZE, MAX_LINES, BADGE, MIN_LON, DETAIL, tipsOf, hasMap, viewOf, layout, mapSvg, legendHtml, altText, mapHtml, SHARE_TIPS, shareKm, shareRow, shareText, canShare, mapButton, shareButton, createController };
});
