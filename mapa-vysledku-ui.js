// Vlastní mapa ve výsledku otázky: záložka Mapa, kreslení na plátno a načítání dílků. Logika (projekce, dílky, popisky) je
// v mapa-vysledku.js, data v data/mapa-vysledku.json a data/mapa-vysledku/. Aplikace volá pane() a render() (app.js).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./mapa-vysledku.js') : root.MudrlantMapaVysledku, root);
    if (isNode) module.exports = api;
    else root.MudrlantMapaVysledkuUi = api;
})(typeof self !== 'undefined' ? self : this, (Mapa, root) => {
    'use strict';

    const PALETTES = {
        light: {
            sea: '#c9dfe8', shallow: '#dbebf1', coast: '#86aab9', land: '#f6f2e8', mine: '#f7e0a0', mineNear: '#faebc4', ice: '#ffffff', shelf: '#e8f1f5', lake: '#c9dfe8', river: '#8dbacb',
            region: '#cfc4ae', border: '#a08f74', borderGlow: 'rgba(255, 255, 255, 0.55)', dot: '#41454a', dotFill: '#ffffff', peak: '#8a5a2b',
            halo: 'rgba(255, 253, 248, 0.92)', seaHalo: 'rgba(219, 235, 241, 0.9)',
            text: { state: '#41454a', islet: '#41454a', pinState: '#673b1a', ocean: '#3f6f84', sea: '#3f6f84', capital: '#212326', city: '#2d3034', town: '#41454a', region: '#6f6a4c', range: '#7a5a34', kraj: '#94571a', river: '#2f7189', lake: '#2f7189', peak: '#7a4a1e' }
        },
        dark: {
            sea: '#1c2b35', shallow: '#233641', coast: '#54707e', land: '#3a3e43', mine: '#665128', mineNear: '#544730', ice: '#5b666d', shelf: '#4b565d', lake: '#1c2b35', river: '#4b8197',
            region: '#565b61', border: '#8c8779', borderGlow: 'rgba(0, 0, 0, 0.35)', dot: '#eeece8', dotFill: '#212326', peak: '#e0b27a',
            halo: 'rgba(29, 32, 35, 0.9)', seaHalo: 'rgba(28, 43, 53, 0.9)',
            text: { state: '#dedad2', islet: '#dedad2', pinState: '#fee2b0', ocean: '#93bfd2', sea: '#93bfd2', capital: '#ffffff', city: '#eeece8', town: '#d6d2ca', region: '#c5c09c', range: '#dcb988', kraj: '#efc55c', river: '#8cc6dc', lake: '#8cc6dc', peak: '#e8c598' }
        }
    };
    const ANTARCTICA = 'Antarktida';

    const pane = () => `
        <div class="absolute inset-0 bg-slate-200 dark:bg-slate-700">
            <div id="result-map" class="absolute inset-0 overflow-hidden" aria-label="Mapa s polohou" role="img"><canvas class="block h-full w-full" aria-hidden="true"></canvas></div>
            <div class="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full drop-shadow-md">
                <i data-lucide="map-pin" class="h-10 w-10 fill-rose-500 stroke-white"></i>
            </div>
            <div class="absolute right-2 top-2 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-md dark:border-slate-600 dark:bg-slate-800/95">
                <button type="button" data-action="zoom-in" aria-label="Přiblížit mapu" class="p-3 text-slate-700 hover:bg-slate-100 disabled:cursor-default disabled:text-slate-300 dark:text-slate-200 dark:hover:bg-slate-700 dark:disabled:text-slate-600"><i data-lucide="plus" class="h-4 w-4"></i></button>
                <button type="button" data-action="zoom-out" aria-label="Oddálit mapu" class="border-t border-slate-200 p-3 text-slate-700 hover:bg-slate-100 disabled:cursor-default disabled:text-slate-300 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700 dark:disabled:text-slate-600"><i data-lucide="minus" class="h-4 w-4"></i></button>
            </div>
            <div class="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-white/85 px-2.5 py-1 text-[10px] text-slate-600 backdrop-blur-sm dark:bg-slate-900/80 dark:text-slate-300">
                <span>Mapa: Natural Earth</span>
                <a id="map-open-link" href="#" target="_blank" rel="noopener noreferrer" class="flex items-center gap-1 font-bold text-brand-700 hover:underline dark:text-brand-300">Otevřít mapu <i data-lucide="external-link" class="h-3 w-3"></i></a>
            </div>
        </div>`;

    // --- Kreslení ---

    const fontOf = (style, family) => `${style.italic ? 'italic ' : ''}${style.weight} ${style.size}px ${family}`;

    const draw = (ctx, { view, cells, seas, names, spot, palette, family }) => {
        const { width, height, zoom } = view;
        const path = () => new root.Path2D();
        const eachVisible = (key, visit, margin = 8) => { for (const cell of cells) for (const at of Mapa.placements(cell, view, margin)) for (const item of cell[key]) if (Mapa.isVisible(item, at, view, margin)) visit(item, at); };
        const pinState = spot.own ? spot.state : -1;
        // Zdaleka je bodů tolik, že na tvaru spojů nezáleží, a zkosené se kreslí rychleji
        ctx.lineJoin = zoom <= 3 ? 'bevel' : 'round';
        ctx.lineCap = 'round';
        ctx.fillStyle = palette.sea;
        ctx.fillRect(0, 0, width, height);

        // Pevnina: nejdřív obrysy se světlou mělčinou, pak výplně. Vnitřní půlku obrysu i švy mezi dílky výplň zakryje.
        // Každý dílek má vlastní cestu: dílky se přes sebe kus překrývají a společná výplň „sudá–lichá“ by v pruhu udělala díru.
        const layers = [];
        for (const cell of cells) for (const at of Mapa.placements(cell, view, 8)) {
            const layer = { land: path(), mine: path(), white: path(), islands: path(), ice: path(), shelves: path() };
            const ringsOf = (list, target) => list.forEach(item => { if (Mapa.isVisible(item, at, view, 8)) item.paths.forEach(ring => Mapa.trace(target, ring, at, true)); });
            for (const entry of cell.states) entry.paths.forEach((ring, index) => {
                if (!Mapa.isVisible(entry.boxes[index], at, view, 8)) return;
                Mapa.trace(layer.land, ring, at, true);
                if (names[entry.state] === ANTARCTICA) Mapa.trace(layer.white, ring, at, true);
                else if (entry.state === pinState) Mapa.trace(layer.mine, ring, at, true);
            });
            ringsOf(cell.islands, layer.islands);
            ringsOf(cell.ice, layer.ice);
            ringsOf(cell.shelves, layer.shelves);
            layers.push(layer);
        }
        const outline = (color, lineWidth) => { ctx.strokeStyle = color; ctx.lineWidth = lineWidth; for (const { land, islands, ice, shelves } of layers) for (const shape of [ice, shelves, land, islands]) ctx.stroke(shape); };
        outline(palette.shallow, zoom <= 3 ? 4 : 8);
        outline(palette.coast, zoom <= 3 ? 1.2 : 1.8);
        // Pod 85. rovnoběžkou už Mercator nic nemá: pokračuje led
        if (view.top + height > view.size) { ctx.fillStyle = palette.ice; ctx.fillRect(0, view.size - view.top - 1, width, view.top + height - view.size + 2); }
        for (const [key, color] of [['land', palette.land], ['islands', palette.land], ['mine', zoom >= Mapa.DETAIL_ZOOM ? palette.mineNear : palette.mine], ['shelves', palette.shelf], ['white', palette.ice], ['ice', palette.ice]]) {
            ctx.fillStyle = color;
            for (const layer of layers) ctx.fill(layer[key], key === 'islands' ? 'nonzero' : 'evenodd');
        }

        // Vody
        const rivers = new Map();
        eachVisible('rivers', (river, at) => {
            if (river.rank > zoom + (zoom >= Mapa.DETAIL_ZOOM ? 1 : 0.5)) return;
            const lineWidth = Math.min(2.4, Math.max(0.6, 0.8 + (zoom - river.rank) * 0.32));
            if (!rivers.has(lineWidth)) rivers.set(lineWidth, path());
            Mapa.trace(rivers.get(lineWidth), river.paths[0], at, false);
        });
        ctx.strokeStyle = palette.river;
        for (const [lineWidth, lines] of rivers) { ctx.lineWidth = lineWidth; ctx.stroke(lines); }
        const lakes = [];
        eachVisible('lakes', (lake, at) => {
            if ((lake.x1 - lake.x0) * at.scale < 2.5 && (lake.y1 - lake.y0) * at.scale < 2.5) return;
            const shape = path();
            lake.paths.forEach(ring => Mapa.trace(shape, ring, at, true));
            lakes.push(shape);
        });
        ctx.strokeStyle = palette.coast;
        ctx.lineWidth = 1.4;
        for (const shape of lakes) ctx.stroke(shape);
        ctx.fillStyle = palette.lake;
        for (const shape of lakes) ctx.fill(shape, 'evenodd');

        // Hranice krajů, států a sporné hranice
        const lines = (key) => { const target = path(); eachVisible(key, (item, at) => item.paths.forEach(line => Mapa.trace(target, line, at, false))); return target; };
        if (zoom >= Mapa.DETAIL_ZOOM) { ctx.strokeStyle = palette.region; ctx.lineWidth = 0.9; ctx.stroke(lines('regions')); }
        const borders = lines('borders'), dashed = lines('dashed');
        if (zoom >= 4) { ctx.strokeStyle = palette.borderGlow; ctx.lineWidth = 3; ctx.stroke(borders); }
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = zoom <= 3 ? 0.7 : 1.2;
        ctx.stroke(borders);
        ctx.lineCap = 'butt';
        ctx.setLineDash([3, 2.5]);
        ctx.stroke(dashed);
        ctx.setLineDash([]);
        ctx.lineCap = 'round';

        // Popisky
        ctx.lineJoin = 'round';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const measured = new Map();
        const measure = (text, style) => {
            const key = `${style.weight}${style.size}${text}`;
            if (!measured.has(key)) { ctx.font = fontOf(style, family); measured.set(key, ctx.measureText(text).width); }
            return measured.get(key);
        };
        const labels = Mapa.layoutLabels({ view, cells, seas, names, pinState, measure });
        for (const { dot, kind } of labels) {
            if (!dot) continue;
            ctx.beginPath();
            if (kind === 'peak') { ctx.moveTo(dot.x, dot.y - 3.6); ctx.lineTo(dot.x + 3.6, dot.y + 2.8); ctx.lineTo(dot.x - 3.6, dot.y + 2.8); ctx.closePath(); ctx.fillStyle = palette.peak; ctx.fill(); continue; }
            ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
            ctx.fillStyle = kind === 'capital' ? palette.dotFill : palette.dot;
            ctx.fill();
            ctx.strokeStyle = kind === 'capital' ? palette.dot : palette.halo;
            ctx.lineWidth = kind === 'capital' ? 1.8 : 0.8;
            ctx.stroke();
        }
        for (const label of labels) {
            const style = Mapa.STYLES[label.style], watery = 'sea' === label.kind;
            ctx.save();
            ctx.translate(label.x, label.y);
            if (label.angle) ctx.rotate(label.angle);
            ctx.font = fontOf(style, family);
            label.lines.forEach((line, index) => {
                const y = (index - (label.lines.length - 1) / 2) * style.size * Mapa.LINE;
                ctx.strokeStyle = watery ? palette.seaHalo : palette.halo;
                ctx.lineWidth = 3;
                ctx.strokeText(line, 0, y);
                ctx.fillStyle = palette.text[label.style];
                ctx.fillText(line, 0, y);
            });
            ctx.restore();
        }
        return labels;
    };

    // --- Vykreslení do záložky ---

    // Kolik rozbalených dílků zůstává v paměti (výřez jich potřebuje nejvýš devět)
    const KEPT_TILES = 24;
    // loadOverview() a loadTile(jméno) vrací slib s JSON
    const create = ({ loadOverview, loadTile }) => {
        let overview = null, shown = null;
        const tiles = new Map();
        const dark = root.matchMedia ? root.matchMedia('(prefers-color-scheme: dark)') : null;
        const loadBase = () => overview ? Promise.resolve(overview) : loadOverview().then(raw => { overview = overview || Mapa.decodeOverview(raw); return overview; });
        const loadCell = (name) => tiles.has(name) ? Promise.resolve() : loadTile(name).then(raw => {
            tiles.set(name, Mapa.decodeTile(name, raw));
            if (tiles.size > KEPT_TILES) tiles.delete(tiles.keys().next().value);
        });

        const paint = () => {
            if (!shown || !overview || !shown.container.isConnected) return;
            const { container, lat, lon, zoom } = shown, canvas = container.querySelector('canvas');
            const width = container.clientWidth, height = container.clientHeight;
            if (!canvas || !width || !height) return;
            const ratio = Math.min(3, Math.max(1, root.devicePixelRatio || 1));
            const view = Mapa.createView({ lat, lon, zoom, width, height });
            const needed = zoom >= Mapa.DETAIL_ZOOM ? Mapa.tilesFor(view, overview.tiles) : [];
            // Než se dílky stáhnou (a bez připojení), kreslí se přehled
            const detailed = zoom >= Mapa.DETAIL_ZOOM && needed.every(name => tiles.has(name));
            // Právě použité dílky vypadnou z paměti jako poslední
            for (const name of needed) if (tiles.has(name)) { const tile = tiles.get(name); tiles.delete(name); tiles.set(name, tile); }
            const cells = detailed ? needed.map(name => tiles.get(name)) : [overview.cell];
            const pixelWidth = Math.round(width * ratio), pixelHeight = Math.round(height * ratio);
            if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) { canvas.width = pixelWidth; canvas.height = pixelHeight; }
            const ctx = canvas.getContext('2d');
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            const labels = draw(ctx, { view, cells, seas: [overview.cell], names: overview.names, spot: shown.spot, palette: PALETTES[dark && dark.matches ? 'dark' : 'light'], family: root.getComputedStyle(container).fontFamily });
            container.dataset.detail = String(detailed);
            container.dataset.labels = labels.map(label => label.name).join('|');
            return needed.filter(name => !tiles.has(name));
        };
        const observer = typeof root.ResizeObserver === 'function' ? new root.ResizeObserver(() => { if (shown && shown.ready) paint(); }) : null;
        if (dark && dark.addEventListener) dark.addEventListener('change', () => { if (shown && shown.ready) paint(); });

        // prefer = jméno státu, ke kterému místo podle hry patří (u míst v Česku)
        const render = (container, { lat, lon, zoom, prefer = '' }) => {
            const same = shown && shown.container === container;
            shown = { container, lat, lon, zoom, ready: false, spot: null };
            const request = shown;
            const frame = container.parentElement;
            for (const [action, limit] of [['zoom-in', Mapa.MAX_ZOOM], ['zoom-out', Mapa.MIN_ZOOM]]) { const button = frame && frame.querySelector(`[data-action="${action}"]`); if (button) button.disabled = zoom === limit; }
            if (observer && !same) { observer.disconnect(); observer.observe(container); }
            return loadBase().then(() => {
                if (shown !== request) return;
                request.spot = Mapa.stateAt(overview.cell, lat, lon, prefer ? overview.names.indexOf(prefer) : -1);
                container.setAttribute('aria-label', Mapa.describe(overview.names, request.spot));
                request.ready = true;
                const missing = paint() || [];
                if (!missing.length) return;
                return Promise.all(missing.map(loadCell)).then(() => { if (shown === request) paint(); }).catch(() => {});
            }).catch(() => { if (shown === request) container.dataset.detail = 'chyba'; });
        };
        return { render };
    };

    return { PALETTES, pane, draw, create };
});
