// Společné hranice pro mapu ve výsledku (scripts/build-mapa-vysledku.mjs): prstence sousedních států se rozeberou na úseky mezi
// uzly, každý úsek se zjednoduší jednou, takže sousedé na sebe po zjednodušení přesně navazují. Úsek se dvěma různými vlastníky
// je hranice. Body jsou celá čísla ve světě Mercatora.
import { simplify, planarArea } from './natural-earth.mjs';

const WIDE = 1 << 20;
const keyOf = (point) => (point[0] + WIDE / 4) * WIDE + point[1] + WIDE / 4;

// Zaokrouhlí na celé jednotky a vyhodí opakované body; prstenec bez zopakovaného prvního bodu
export const snapRing = (points) => {
    const out = [];
    for (const [x, y] of points) {
        const point = [Math.round(x), Math.round(y)];
        const last = out[out.length - 1];
        if (!last || last[0] !== point[0] || last[1] !== point[1]) out.push(point);
    }
    while (out.length > 1 && out[0][0] === out[out.length - 1][0] && out[0][1] === out[out.length - 1][1]) out.pop();
    return out;
};

// rings: [{ owner, points }] → { rings: [{ owner, points, area }], borders: [{ owners: [a, b], points }] }
// tolerance v jednotkách světa, isFixed(bod) = bod, který musí zůstat (šev na 180. poledníku)
export const simplifyShared = (rings, tolerance, isFixed = () => false) => {
    const neighbours = new Map(), edges = new Map();
    const addNeighbour = (from, to) => { const list = neighbours.get(from); if (!list) neighbours.set(from, [to]); else if (!list.includes(to)) list.push(to); };
    const edgeKey = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`;
    for (const ring of rings) {
        const { points, owner } = ring;
        for (let i = 0; i < points.length; i++) {
            const a = keyOf(points[i]), b = keyOf(points[(i + 1) % points.length]);
            addNeighbour(a, b);
            addNeighbour(b, a);
            const key = edgeKey(a, b), owners = edges.get(key);
            if (!owners) edges.set(key, [owner]); else if (!owners.includes(owner)) owners.push(owner);
        }
    }
    const ownersOf = (a, b) => edges.get(edgeKey(a, b));
    const nodes = new Set();
    for (const [vertex, list] of neighbours) {
        if (list.length !== 2) { nodes.add(vertex); continue; }
        const first = ownersOf(vertex, list[0]), second = ownersOf(vertex, list[1]);
        if (first.length !== second.length || first.some(owner => !second.includes(owner))) nodes.add(vertex);
    }
    const cache = new Map();
    const borders = [];
    const simplifyArc = (points) => {
        const first = keyOf(points[0]), last = keyOf(points[points.length - 1]);
        const second = keyOf(points[1]), penultimate = keyOf(points[points.length - 2]);
        const reversed = first > last || (first === last && second > penultimate);
        const key = reversed ? `${last}:${penultimate}:${first}:${points.length}` : `${first}:${second}:${last}:${points.length}`;
        let arc = cache.get(key);
        if (!arc) {
            const canonical = reversed ? [...points].reverse() : points;
            arc = simplify(canonical, tolerance, isFixed);
            cache.set(key, arc);
            const owners = ownersOf(first, second);
            if (owners.length > 1) borders.push({ owners: owners.slice(0, 2), points: arc, source: canonical });
        }
        return reversed ? [...arc].reverse() : arc;
    };
    const result = rings.map(({ owner, points }) => {
        if (points.length < 3) return { owner, points, area: 0 };
        let start = points.findIndex(point => nodes.has(keyOf(point)));
        if (start < 0) start = points.reduce((best, point, index) => keyOf(point) < keyOf(points[best]) ? index : best, 0);
        const rotated = [...points.slice(start), ...points.slice(0, start + 1)];
        const out = [];
        let arc = [rotated[0]];
        for (let i = 1; i < rotated.length; i++) {
            arc.push(rotated[i]);
            if (i === rotated.length - 1 || nodes.has(keyOf(rotated[i]))) {
                out.push(...simplifyArc(arc).slice(0, -1));
                arc = [rotated[i]];
            }
        }
        return { owner, points: out, area: planarArea(points) };
    });
    return { rings: result, borders };
};

// Spojí navazující čáry se stejným klíčem do delších (hranice, řeky)
export const joinLines = (lines) => {
    const ends = new Map();
    const pieces = lines.map(points => ({ points, used: false }));
    const register = (piece) => { for (const point of [piece.points[0], piece.points[piece.points.length - 1]]) { const key = keyOf(point); if (!ends.has(key)) ends.set(key, []); ends.get(key).push(piece); } };
    pieces.forEach(register);
    const out = [];
    for (const piece of pieces) {
        if (piece.used) continue;
        piece.used = true;
        let points = piece.points;
        for (const atEnd of [true, false]) {
            for (;;) {
                const tip = atEnd ? points[points.length - 1] : points[0];
                const options = (ends.get(keyOf(tip)) || []).filter(other => !other.used);
                // V rozvětvení se nenavazuje (hranice tří států), pokračuje jen jednoznačný úsek
                if (options.length !== 1 || (ends.get(keyOf(tip)) || []).length !== 2) break;
                const next = options[0];
                next.used = true;
                const starts = keyOf(next.points[0]) === keyOf(tip);
                if (atEnd) points = [...points, ...(starts ? next.points : [...next.points].reverse()).slice(1)];
                else points = [...(starts ? [...next.points].reverse() : next.points).slice(0, -1), ...points];
            }
        }
        out.push(points);
    }
    return out;
};
