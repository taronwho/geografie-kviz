# Výrazy tvorů Hnízda složené z vlastního těla (docs/obrazky/103-vyrazy-opravy.md). Zdroj výrazu z generátoru občas překreslí i okolí
# oka (kokatrici zmizela červená kůže, beruška a salamandra dostaly víčka cizí barvy, vzoru zůstal v oblouku kus duhovky, při mrknutí
# zmizela pusa). U tvorů z tabulky EYES se proto výraz nekreslí podle zdroje, ale z těla: kůže pod okem se dopočítá z okolí, víčko
# má barvu hlavy, čáru oka barvu obrysu a otevřené oko zůstane vlastní (duhovka i kresba vzoru). Stejný předpis platí pro původní
# tělo i pro vzory, protože vzor má oči na stejném místě.
# Používá scripts/hnizdo-art.py (owls, pattern_layers): make(název těla, výraz, obrázek těla) → (výsledek, maska) nebo None.
# Vše v bodech zdroje 1024 × 1024. Souřadnice v předpisu oka (u, v): střed oka 0, okraj oka ±1, v dolů.
import numpy as np
import cv2

SS = 6  # převzorkování kreslených čar

# Oči podle těla: poly = vnější kraj tmavého obrysu oka, nebo ell = (střed x, y, poloměr x, y); in = strana nosu (1 vpravo, -1 vlevo),
# w = tloušťka čáry, další klíče upravují jednotlivé výrazy (výchozí hodnoty v DEFAULT). make = které výrazy se skládají z těla,
# only = výrazy, u kterých stačí zdroj z generátoru omezit na oči (pusa a zbytek hlavy zůstanou z těla).
DEFAULT = {
    'in': 1, 'w': 4.5, 'grow': 5,
    # zavřené: konce a střed oblouku, stín záhybu víčka
    'closed': [(-0.98, 0.12), (-0.5, 0.52), (0.05, 0.68), (0.6, 0.5), (0.98, 0.14)], 'crease': 0.42, 'bulge': 0.1,
    # šťastné: oblouk nahoru
    'happy': [(-0.84, 0.42), (-0.5, -0.22), (0.02, -0.46), (0.54, -0.2), (0.86, 0.44)], 'happy_w': 1.25,
    # smutné: hrana víčka od nosu k vnějšímu koutku (u se počítá od nosu), obočí nad okem
    'sad': [(1.02, -0.62), (0.4, -0.36), (-0.3, -0.12), (-1.06, 0.1)], 'brow': [(0.95, -1.75), (0.45, -1.42), (-0.1, -1.24), (-0.75, -1.12)],
    'brow_w': 1.0, 'tear': None,
    # velké: zvětšení vlastního oka a jiskry navíc [(u, v, velikost, 'star'|'dot')]
    'big': 1.24, 'big_at': (0, 0), 'sparks': [(0.3, -0.36, 0.34, 'star'), (-0.42, 0.28, 0.13, 'dot')],
}

BERUSKA = {'w': 6.8, 'closed': [(-0.95, 0.12), (-0.66, 0.66), (0, 0.92), (0.66, 0.66), (0.95, 0.12)], 'crease': 0, 'bulge': 0,
           'happy': [(-0.86, 0.38), (-0.6, -0.3), (0, -0.62), (0.6, -0.3), (0.86, 0.38)], 'happy_w': 1.2,
           'brow': None, 'big': 1.2, 'sparks': [(-0.42, -0.08, 0.13, 'dot')]}
_B5 = {'mouth': [(707, 564), (717, 573.5), (733, 577.5), (749, 572), (760, 557)], 'frown': [(711, 577), (720, 567.5), (734, 563.5), (748, 567), (757, 576)],
       'eyes': [{'ell': (653.8, 527.3, 34.4, 36.6), 'in': 1, 'tear': (-0.62, 0.86, 0.3)}, {'ell': (788.3, 508.5, 27.2, 33.6), 'in': -1, 'tear': (-0.45, 0.88, 0.3)}],
       'base': BERUSKA, 'make': ('zavrene', 'stastne', 'smutne', 'velke')}

KOKATRICE = {'w': 4.2, 'sad': [(1.0, -0.72), (0.45, -0.3), (-0.25, -0.02), (-1.12, 0.12)], 'brow': None, 'tear': (-0.3, 1.0, 0.36)}

EYES = {
    'hnizdo-kokatrice-5': {'make': ('zavrene', 'stastne', 'smutne', 'velke'), 'eyes': [{
        'poly': [(596, 228), (604, 220.5), (614, 214), (624, 213), (633, 217), (639, 225), (641, 235), (634, 240.5), (628, 244), (621, 245), (610, 241), (604, 233.5)],
        'c': (621.5, 229.5), 'r': (19, 16), **KOKATRICE}]},
    'hnizdo-kokatrice-4': {'make': ('zavrene', 'stastne', 'smutne', 'velke'), 'eyes': [{
        'poly': [(607, 234), (618, 225.5), (628, 217), (638, 214.5), (648, 218), (656, 228), (660, 239), (658, 243.5), (648, 249), (638, 251), (626, 249), (617, 242.5), (613, 236)],
        'c': (637, 233), 'r': (21.5, 18), **KOKATRICE}]},
}


# --- kreslení ---
def spline(pts, n=24, closed=False):
    """Hladká křivka (Catmull-Rom) přes body."""
    p = np.array(pts, np.float64)
    if closed: q = np.vstack([p[-1], p, p[0], p[1]])
    else: q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    out = []
    for a, b, c, d in zip(q[:-3], q[1:-2], q[2:-1], q[3:]):
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    out = np.vstack(out)
    return out if closed else np.vstack([out, p[-1:]])


class Window:
    """Výřez obrázku, ve kterém se kreslí (x0, y0 = levý horní roh, w, h)."""
    def __init__(self, pts, shape, pad):
        p = np.array(pts)
        self.x0, self.y0 = max(0, int(p[:, 0].min() - pad)), max(0, int(p[:, 1].min() - pad))
        self.x1, self.y1 = min(shape[1], int(p[:, 0].max() + pad)), min(shape[0], int(p[:, 1].max() + pad))
        self.w, self.h = self.x1 - self.x0, self.y1 - self.y0
        self.sl = (slice(self.y0, self.y1), slice(self.x0, self.x1))
        yy, xx = np.mgrid[self.y0:self.y1, self.x0:self.x1].astype(np.float32)
        self.xx, self.yy = xx, yy

    def _pts(self, p):
        # střed bodu obrázku (x, y) leží v převzorkovaném plátně na (x + 0,5) · SS
        return np.round((np.asarray(p, np.float64) - [self.x0, self.y0] + 0.5) * SS * 16).astype(np.int32)

    def _down(self, big):
        return cv2.resize(big, (self.w, self.h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255

    def fill(self, poly):
        big = np.zeros((self.h * SS, self.w * SS), np.uint8)
        cv2.fillPoly(big, [self._pts(poly)], 255, shift=4)
        return self._down(big)

    def stroke(self, path, w, ends=(0.45, 0.45), taper=0.22):
        """Čára s kulatými konci: tloušťka w, ke koncům se na délce taper zúží na podíl ends (začátek, konec)."""
        big = np.zeros((self.h * SS, self.w * SS), np.uint8)
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(path, axis=0).T))]
        t = np.linspace(0, d[-1], max(8, int(d[-1] * 3)))
        x, y = np.interp(t, d, path[:, 0]), np.interp(t, d, path[:, 1])
        s = t / d[-1]
        k = np.minimum(ends[0] + (1 - ends[0]) * np.clip(s / taper, 0, 1) ** 0.7, ends[1] + (1 - ends[1]) * np.clip((1 - s) / taper, 0, 1) ** 0.7)
        for (px, py), r in zip(self._pts(np.c_[x, y]), w / 2 * k * SS):
            cv2.circle(big, (int(px), int(py)), int(round(r * 16)), 255, -1, shift=4)
        return self._down(big)


def mix(rgb, a, color):
    a = a[..., None] if a.ndim == 2 else a
    return rgb * (1 - a) + np.asarray(color, np.float32) * a


def luma(a):
    return 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]


def skin_fill(rgb, mask, block=None):
    """Kůže místo oka: body masky dostanou plynulý přechod barev z jejího okraje (Laplaceova rovnice). Body block (obrys hlavy,
    odlesk) barvu nedávají, od nich se nic nešíří."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.linalg import spsolve
    h, w = mask.shape
    block = np.zeros_like(mask) if block is None else block & ~mask
    idx = -np.ones(mask.shape, int)
    ys, xs = np.nonzero(mask)
    idx[ys, xs] = np.arange(len(ys))
    rows, cols, vals, diag, rhs = [], [], [], np.zeros(len(ys)), np.zeros((len(ys), 3))
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        ny, nx = np.clip(ys + dy, 0, h - 1), np.clip(xs + dx, 0, w - 1)
        ok = ~block[ny, nx]
        inner = ok & mask[ny, nx]
        rows.append(np.nonzero(inner)[0]); cols.append(idx[ny, nx][inner]); vals.append(-np.ones(inner.sum()))
        edge = ok & ~mask[ny, nx]
        rhs[edge] += rgb[ny[edge], nx[edge]]
        diag += ok
    n = np.arange(len(ys))
    A = coo_matrix((np.r_[np.concatenate(vals), np.maximum(diag, 1e-3)], (np.r_[np.concatenate(rows), n], np.r_[np.concatenate(cols), n]))).tocsr()
    out = rgb.copy()
    for c in range(3): out[ys, xs, c] = spsolve(A, rhs[:, c])
    return out


class Eye:
    def __init__(self, spec, base, body):
        self.s = s = {**DEFAULT, **base, **spec}
        if 'ell' in s:
            cx, cy, rx, ry = s['ell']
            t = np.linspace(0, 2 * np.pi, 96, endpoint=False)
            self.poly = np.c_[cx + rx * np.cos(t), cy + ry * np.sin(t)]
            self.c, self.r = (cx, cy), (rx, ry)
        else:
            self.poly = spline(s['poly'], 8, closed=True)
            lo, hi = self.poly.min(0), self.poly.max(0)
            self.c, self.r = s.get('c', tuple((lo + hi) / 2)), s.get('r', tuple((hi - lo) / 2))
        self.win = Window(self.poly, body.shape, 34 + 1.4 * max(self.r))
        self.B = body[self.win.sl].astype(np.float32)
        self.eye = self.win.fill(self.poly)
        out = cv2.distanceTransform((self.eye <= 0.02).astype(np.uint8), cv2.DIST_L2, 5)
        self.hole = out <= s['grow']
        self.soft = np.clip((s['grow'] - out) / 2 + 0.25, 0, 1).astype(np.float32)  # měkký přechod dopočítané kůže do těla
        # Barva čáry = tmavý obrys oka tohoto těla (u vzorů jiná než u původního)
        rim = (self.eye > 0.9) & (cv2.erode((self.eye > 0.9).astype(np.uint8), np.ones((9, 9), np.uint8)) == 0)
        L = luma(self.B)
        dark = rim & (L <= np.percentile(L[rim], 45))
        self.line = np.array(s['line'], np.float32) if 'line' in s else np.median(self.B[dark], axis=0)
        # Obrys hlavy, krémový okraj a výrazné odlesky těsně u oka kůži nedávají
        ring = cv2.dilate(self.hole.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & ~self.hole
        med = np.median(self.B[ring], axis=0)
        far = np.abs(self.B - med).max(axis=2) > s.get('skin_tol', 70)
        self.skin = skin_fill(self.B, self.hole, far)

    def uv(self, pts, mirror=False):
        k = self.s['in'] if mirror else 1
        return np.array([(self.c[0] + k * u * self.r[0], self.c[1] + v * self.r[1]) for u, v in pts])

    def lid(self, alpha, top=True):
        """Víčko v barvě hlavy: jemně vypouklé (světlejší nad středem) a s měkkým záhybem podél horního kraje oka."""
        s, w = self.s, self.win
        out = self.skin.copy()
        if s['bulge']:
            cx, cy = self.c[0] - 0.1 * self.r[0], self.c[1] - 0.18 * self.r[1]
            g = np.exp(-((w.xx - cx) / (0.62 * self.r[0])) ** 2 - ((w.yy - cy) / (0.5 * self.r[1])) ** 2)
            out = out + (255 - out) * (s['bulge'] * g * self.eye)[..., None]
        if s['crease'] and top:
            arc = spline(self.uv([(-0.9, -0.28), (-0.55, -0.72), (0, -0.92), (0.55, -0.72), (0.9, -0.28)]))
            c = w.stroke(arc, s['w'] * 0.42, (0.2, 0.2), 0.4)
            out = mix(out, c * s['crease'], self.line * 0.6 + self.skin * 0.4)
        return mix(self.B, alpha, out) if alpha is not None else out

    def zavrene(self):
        out = self.lid(self.soft)
        return mix(out, self.win.stroke(spline(self.uv(self.s['closed'], True)), self.s['w']), self.line)

    def stastne(self):
        out = mix(self.B, self.soft, self.skin)
        return mix(out, self.win.stroke(spline(self.uv(self.s['happy'], True)), self.s['w'] * self.s['happy_w'], (0.8, 0.8)), self.line)

    def smutne(self):
        s, w = self.s, self.win
        edge = spline(self.uv(s['sad'], True))
        # Víčko = vše z oka nad jeho hranou (i s obrysem oka)
        far = np.array([[self.c[0] + s['in'] * 3 * self.r[0], self.c[1] - 4 * self.r[1]], [self.c[0] - s['in'] * 3 * self.r[0], self.c[1] - 4 * self.r[1]]])
        e0 = edge[0] + (edge[0] - edge[3]) * 40
        e1 = edge[-1] + (edge[-1] - edge[-4]) * 40
        above = w.fill(np.vstack([e0, edge, e1, far[::-1]]))
        out = self.lid(above * self.soft)
        # Obrys oka na okraji víčka zůstane naznačený slabou linkou, ať má víčko tvar
        rim = np.clip(self.eye - w.fill((self.poly - self.c) * (1 - 2.2 / min(self.r)) + self.c), 0, 1) * above
        out = mix(out, rim * s.get('lid_rim', 0.35), self.line * 0.6 + self.skin * 0.4)
        out = mix(out, w.stroke(edge, s['w'] * 0.95, (0.6, 0.6)), self.line)
        if s['brow']: out = mix(out, w.stroke(spline(self.uv(s['brow'], True)), s['w'] * s['brow_w'], (0.75, 0.3), 0.4), self.line)
        if s['tear']: out = self.tear(out, *s['tear'])
        return out

    def tear(self, out, u, v, size):
        """Slza na spodním kraji oka: světle modrá kapka s tmavším okrajem a odleskem."""
        w, r = self.win, size * self.r[1]
        cx, cy = self.uv([(u, v)], True)[0]
        t = np.linspace(0, 2 * np.pi, 64, endpoint=False)
        drop = np.c_[cx + 1.05 * r * np.sin(t) * (1 - 0.42 * np.maximum(np.cos(t), 0) ** 2), cy - r * np.cos(t) * np.where(np.cos(t) > 0, 1.25, 0.9)]
        body = w.fill(drop)
        inner = w.fill((drop - [cx, cy]) * 0.74 + [cx, cy])
        out = mix(out, body * 0.95, (112, 150, 168))
        shade = np.clip((w.yy - (cy - r)) / (2 * r), 0, 1)[..., None]
        out = out * (1 - inner[..., None]) + (np.array([172, 208, 220]) * (1 - shade) + np.array([214, 236, 242]) * shade) * inner[..., None]
        a = np.linspace(0, 2 * np.pi, 40)
        return mix(out, w.fill(np.c_[cx - 0.3 * r + 0.2 * r * np.cos(a), cy - 0.1 * r + 0.26 * r * np.sin(a)]), (255, 255, 255))

    def velke(self):
        """Vlastní oko zvětšené kolem středu (duhovka i kresba vzoru zůstanou) a jiskry navíc."""
        s, w = self.s, self.win
        k = s['big']
        cx, cy = self.c[0] - w.x0, self.c[1] - w.y0
        tx, ty = s['big_at'][0] * self.r[0], s['big_at'][1] * self.r[1]
        M = np.float32([[k, 0, cx - k * cx + tx], [0, k, cy - k * cy + ty]])
        big = cv2.warpAffine(self.B, M, (w.w, w.h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).clip(0, 255)
        a = w.fill((self.poly - self.c) * k + self.c + [tx, ty])
        out = mix(mix(self.B, self.soft, self.skin), a, big)
        for u, v, size, kind in s['sparks']:
            px, py = self.c[0] + s['in'] * u * self.r[0] * k + tx, self.c[1] + v * self.r[1] * k + ty
            r = size * min(self.r) * k
            t = np.linspace(0, 2 * np.pi, 96, endpoint=False)
            # čtyřcípá hvězda s prohnutými hranami (superelipsa), nebo kulatý odlesk
            rad = r * 1.3 * (np.abs(np.cos(t)) ** 0.62 + np.abs(np.sin(t)) ** 0.62) ** (-1 / 0.62) if kind == 'star' else r
            out = mix(out, w.fill(np.c_[px + rad * np.sin(t), py - rad * np.cos(t)]), (255, 253, 250))
        return out


def frown(body, spec):
    """Smutná pusa: čára úsměvu se zakryje kůží a nakreslí se oblouček dolů."""
    path = spline(spec['mouth'])
    win = Window(np.vstack([path, spec['frown']]), body.shape, 24)
    B = body[win.sl].astype(np.float32)
    line = win.stroke(path, spec.get('mouth_w', 7) + 5, (1, 1))
    color = np.median(B[win.stroke(path, 3, (1, 1)) > 0.95], axis=0)
    out = skin_fill(B, line > 0.02)
    return win, mix(out, win.stroke(spline(spec['frown']), spec.get('mouth_w', 7), (0.85, 0.85)), color)


def regions(name, shape, grow=10):
    """Měkká maska očí těla (0–1): pro výrazy only a pro kontrolu okolí oka."""
    m = np.zeros(shape[:2], np.uint8)
    for e in EYES[name]['eyes']:
        eye = Eye.__new__(Eye)
        s = {**DEFAULT, **EYES[name].get('base', {}), **e}
        if 'ell' in s:
            cx, cy, rx, ry = s['ell']
            cv2.ellipse(m, (int(cx), int(cy)), (int(rx), int(ry)), 0, 0, 360, 1, -1)
        else: cv2.fillPoly(m, [np.round(spline(s['poly'], 8, closed=True)).astype(np.int32)], 1)
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1,) * 2))
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 3)


def make(name, expr, body, vzor=''):
    """Výraz složený z těla: (RGB float 1024², maska 0–1), nebo None, když se u těla bere zdroj z generátoru."""
    spec = EYES.get(name)
    if vzor and spec: spec = {**spec, **spec.get('vzory', {}).get(vzor, {})}
    if not spec or expr not in spec.get('make', ()): return None
    out = body.astype(np.float32).copy()
    for e in spec['eyes']:
        eye = Eye(e, spec.get('base', {}), out)
        out[eye.win.sl] = getattr(eye, expr)()
    if expr == 'smutne' and 'mouth' in spec:
        win, part = frown(out, spec)
        out[win.sl] = part
    diff = (np.abs(out - body).max(axis=2) > 1.5).astype(np.uint8)
    mask = cv2.dilate(diff, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
    return out, cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 2)
