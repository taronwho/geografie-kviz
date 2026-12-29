// Mapa světa na osobní stránce cestovního pasu (passport-ui.js): poznané státy vybarvené inkoustem svého světadílu, ostatní jen
// naznačené. Tvary jsou z přehledu mapy výsledku (data/mapa-vysledku.json, docs/sovicka/154), žádný cizí server. Data jsou
// v Mercatoru, tady se převedou do projekce Natural Earth, ve které je celý svět na výšku telefonu dobře čitelný. Antarktida v pasu není.
// Převod a kreslení na plátno bez DOMu, testy v tests/passport-mapa.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(root.MudrlantMapaVysledku || (isNode ? require('./mapa-vysledku.js') : null));
    if (isNode) module.exports = api;
    else root.MudrlantPassportMapa = api;
})(typeof self !== 'undefined' ? self : this, (Mapa) => {
    'use strict';
    // Poledník uprostřed: řez světem vede Beringovým průlivem, takže Rusko i Aljaška zůstanou vcelku
    const CENTER = 11.3;
    const NORTH = 83.6, SOUTH = -56;
    const SKIP = 'Antarktida';
    // Projekce Natural Earth (polynom Šavrič a kol.), výsledek v radiánech
    const forward = (lat, lon) => {
        const l = (lon - CENTER) * Math.PI / 180, p = lat * Math.PI / 180, p2 = p * p, p4 = p2 * p2;
        return [l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4))),
            -p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))];
    };
    const EDGE = forward(0, CENTER + 180)[0], TOP = forward(NORTH, CENTER)[1], BOTTOM = forward(SOUTH, CENTER)[1];
    // Šířka : výška mapy
    const ASPECT = 2 * EDGE / (BOTTOM - TOP);

    // Státy z dat: [{ name, rings: [Float32Array x, y…], x, y (střed největšího kusu), size (jeho větší rozměr) }] v radiánech projekce
    const buildShapes = (raw) => {
        const { names, cell } = Mapa.decodeOverview({ states: raw.states, s: raw.s, tiles: '' });
        const world = 2 ** cell.bits;
        return cell.states.filter(entry => names[entry.state] !== SKIP).map(entry => {
            let size = 0, x = 0, y = 0;
            const rings = entry.paths.map((path, index) => {
                // Kus na západ od řezu patří na východní konec mapy (Čukotka)
                const box = entry.boxes[index], turn = (box.x0 + box.x1) / 2 / world * 360 - 180 < CENTER - 180 ? 360 : 0;
                const out = new Float32Array(path.length);
                let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
                for (let i = 0; i < path.length; i += 2) {
                    const [lat, lon] = Mapa.unproject(path[i] / world, path[i + 1] / world);
                    const [px, py] = forward(lat, Math.min(CENTER + 180, Math.max(CENTER - 180, lon + turn)));
                    out[i] = px; out[i + 1] = py;
                    if (px < x0) x0 = px;
                    if (px > x1) x1 = px;
                    if (py < y0) y0 = py;
                    if (py > y1) y1 = py;
                }
                const wide = Math.max(x1 - x0, y1 - y0);
                if (wide > size) { size = wide; x = (x0 + x1) / 2; y = (y0 + y1) / 2; }
                return out;
            });
            return { name: names[entry.state], rings, x, y, size };
        });
    };

    // Stát menší než DOT bodů obrazovky je na mapě tečka, ať má každé razítko stopu
    const DOT = 3.4;
    // Kreslení do plátna width × height (body obrazovky, měřítko plátna nastaví volající). colors = { land, coast, line, gap }, inkOf(name) =
    // barva státu s razítkem, '' bez razítka a null pro území, které
    // v pasu není (Grónsko a další, bez tečky). Vrací počet vybarvených států.
    const draw = (target, shapes, { width, height, colors, inkOf }) => {
        const scale = width / (2 * EDGE), dx = width / 2, dy = -TOP * scale;
        const put = (rings) => {
            target.beginPath();
            for (const ring of rings) {
                let lastX = NaN, lastY = NaN;
                for (let i = 0; i < ring.length; i += 2) {
                    // Mřížka třetiny bodu: sousedé na sebe pořád navazují a většina bodů ubude
                    const x = Math.round((ring[i] * scale + dx) * 3) / 3, y = Math.round((ring[i + 1] * scale + dy) * 3) / 3;
                    if (x === lastX && y === lastY) continue;
                    if (i) target.lineTo(x, y); else target.moveTo(x, y);
                    lastX = x; lastY = y;
                }
                target.closePath();
            }
        };
        target.clearRect(0, 0, width, height);
        // Síť poledníků a rovnoběžek jako v atlase
        target.strokeStyle = colors.line;
        target.lineWidth = 0.6;
        target.beginPath();
        for (let lon = -180; lon <= 180; lon += 30) for (let lat = SOUTH; lat <= NORTH; lat += 4) { const [x, y] = forward(lat, CENTER + lon); if (lat === SOUTH) target.moveTo(x * scale + dx, y * scale + dy); else target.lineTo(x * scale + dx, y * scale + dy); }
        for (let lat = -30; lat <= 60; lat += 30) { const [x, y] = forward(lat, CENTER + 180); target.moveTo(dx - x * scale, y * scale + dy); target.lineTo(dx + x * scale, y * scale + dy); }
        target.stroke();
        target.lineJoin = 'round';
        const inked = [], dots = [];
        // Nejdřív země bez razítka, na ně vybarvené, nakonec tečky
        for (const shape of shapes) {
            const ink = inkOf(shape.name);
            if (shape.size * scale < DOT) dots.push([shape, ink]);
            if (ink) { inked.push([shape, ink]); continue; }
            put(shape.rings);
            target.fillStyle = colors.land;
            target.fill('evenodd');
            target.strokeStyle = colors.coast;
            target.lineWidth = 0.5;
            target.stroke();
        }
        for (const [shape, ink] of inked) {
            put(shape.rings);
            target.fillStyle = ink;
            target.fill('evenodd');
            target.strokeStyle = colors.gap;
            target.lineWidth = 0.6;
            target.stroke();
        }
        for (const [shape, ink] of dots.sort((a, b) => Boolean(a[1]) - Boolean(b[1]))) {
            if (ink === null) continue;
            target.beginPath();
            target.arc(shape.x * scale + dx, shape.y * scale + dy, ink ? 2.1 : 1, 0, Math.PI * 2);
            target.fillStyle = ink || colors.coast;
            target.fill();
            if (ink) { target.strokeStyle = colors.gap; target.lineWidth = 0.7; target.stroke(); }
        }
        return inked.length;
    };

    return { CENTER, ASPECT, DOT, forward, buildShapes, draw };
});
