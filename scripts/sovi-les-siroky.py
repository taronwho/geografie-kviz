# Soví les dokreslený do stran (docs/OBRAZKY.md oddíl 49, č. 1440–1442): z generací Seedream 5.5 složí branding/hnizdo/sovi-les-siroky*.png
# (čtverec 3072 × 3072 v měřítku původního obrázku, uprostřed na (768, 176) pixel po pixelu původní sovi-les*.png 1536 × 2720).
# Generátor dostal původní obrázek uprostřed šedého čtverce a šedou dokreslil; střed přitom trochu překreslí, zvětší nebo zmenší,
# proto se jeho okraje berou až po zarovnání na původní obrázek:
#  1. afinní zarovnání celé generace na původní obrázek (ECC jako snímky křídel ve scripts/hnizdo-art.py),
#  2. jemné doladění optickým tokem: posun obsahu generace proti původnímu obrázku se změří uvnitř původního obrázku a u jeho okraje
#     se přenese ven (do 240 px odezní), takže kmeny a větve na hranici navazují i tam, kde generátor střed trochu pokřivil,
#  3. barva a tón: rozdíl (původní − dokreslené) na hranici se přenese ven ve dvou měřítkách (hrubý do 64 px, jemný do 16 px),
#  4. soumrak: levý horní roh dokreslil generátor jinak než původní obrázek (velká větev přes korunu); šedý pás vedle rohu dokreslil
#     druhý průchod (oprava.png, výřez plátna 0–1536 × 0–1536) a kousek nad rohem a vlevo od horní části původního obrázku pokračuje
#     původní koruna zrcadlově (u hranice přesně původní obrázek, pak se měkce prolne do dokreslené plochy),
#  5. uprostřed přesně původní obrázek.
# Spuštění: python3 scripts/sovi-les-siroky.py <složka> [název …]   (ve složce soumrak.png, oprava.png, den.png, noc.png = stažené generace
# z flow z9RwWAm8DBjyQtzr0wQv, uzly „1440 sovi-les-siroky“, „1440a … oprava rohu“, „1441 sovi-les-siroky-den“, „1442 …-noc“)
# Pak python3 scripts/hnizdo-art.py sovi-les-siroky sovi-les-siroky-den sovi-les-siroky-noc
import os, sys
import numpy as np
import cv2

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'branding', 'hnizdo')
OX, OY, S = 768, 176, 3072
PATCH = {'box': (0, 0, 1536, 1536), 'gray': [(500, 0, 768, 760), (500, 0, 1150, 176)]}
MIRROR = {'left': (180, 440, 560), 'top': (176, 960, 1150)}
JOBS = [('sovi-les-siroky', 'sovi-les', 'soumrak.png', True), ('sovi-les-siroky-den', 'sovi-les-den', 'den.png', False),
        ('sovi-les-siroky-noc', 'sovi-les-noc', 'noc.png', False)]


def gray(a, f=1.0):
    g = cv2.cvtColor(a.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    return cv2.resize(g, None, fx=f, fy=f, interpolation=cv2.INTER_AREA) if f != 1 else g


def align(orig, gen):
    """Afinní transformace souřadnic původního obrázku do generace (ECC, nejdřív na čtvrtině, pak na polovině rozlišení)."""
    s0 = gen.shape[0] / S
    warp = np.array([[s0, 0, OX * s0], [0, s0, OY * s0]], np.float32)
    crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-7)
    for f in (0.25, 0.5):
        w = warp.copy()
        w[:, 2] *= f
        cc, w = cv2.findTransformECC(gray(orig, f), gray(gen, f), w, cv2.MOTION_AFFINE, crit, None, 5)
        warp = w.copy()
        warp[:, 2] /= f
    print(f'  zarovnání cc {cc:.4f}, měřítko {warp[0, 0]:.4f} × {warp[1, 1]:.4f} (čekané {s0:.4f})')
    return warp


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def outside_dist():
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    dx = np.maximum(0, np.maximum(OX - xx, xx - (OX + OW - 1)))
    dy = np.maximum(0, np.maximum(OY - yy, yy - (OY + OH - 1)))
    cy = np.clip(yy - OY, 0, OH - 1).astype(np.int32)
    cx = np.clip(xx - OX, 0, OW - 1).astype(np.int32)
    return xx, yy, np.hypot(dx, dy), cy, cx


def compose(orig, gen, patch=None, mirror=None):
    global OW, OH
    OH, OW = orig.shape[:2]
    M = align(orig, gen)
    # Plátno → generace: gen = M · (plátno − posun)
    C = M.astype(np.float64) @ np.array([[1, 0, -OX], [0, 1, -OY], [0, 0, 1]], np.float64)
    canvas = cv2.warpAffine(gen, C, (S, S), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
    if patch is not None:
        x0, y0, x1, y1 = PATCH['box']
        p = cv2.resize(patch, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA).astype(np.float32)
        mask = np.zeros((y1 - y0, x1 - x0), np.float32)
        for gx0, gy0, gx1, gy1 in PATCH['gray']: mask[gy0 - y0:gy1 - y0, gx0 - x0:gx1 - x0] = 1
        grown = cv2.dilate(mask, np.ones((25, 25), np.uint8))
        alpha = np.maximum(mask, cv2.GaussianBlur(grown, (0, 0), 6) * grown)[..., None]
        canvas[y0:y1, x0:x1] = canvas[y0:y1, x0:x1] * (1 - alpha) + p * alpha
    xx, yy, dist, cy, cx = outside_dist()
    # Optický tok (polovina rozlišení, vyhlazený, nejvýš 40 px): kde je obsah generace proti původnímu obrázku
    inner = canvas[OY:OY + OH, OX:OX + OW]
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    a8 = (gray(orig, 0.5) * 255).astype(np.uint8)
    b8 = (gray(inner, 0.5) * 255).astype(np.uint8)
    flow = cv2.resize(dis.calc(a8, b8, None), (OW, OH), interpolation=cv2.INTER_LINEAR) * 2
    flow = cv2.GaussianBlur(flow, (0, 0), 12)
    mag = np.hypot(flow[..., 0], flow[..., 1])
    flow *= np.minimum(1, 40 / np.maximum(mag, 1e-3))[..., None]
    edge = np.concatenate([flow[:, :24].reshape(-1, 2), flow[:, -24:].reshape(-1, 2), flow[:24].reshape(-1, 2), flow[-24:].reshape(-1, 2)])
    print(f'  tok u okraje: průměr {np.hypot(*edge.T).mean():.2f} px, max {np.hypot(*edge.T).max():.1f} px')
    fade = smooth(1 - dist / 240)[..., None]
    disp = flow[cy, cx] * fade
    canvas = cv2.remap(canvas, xx + disp[..., 0], yy + disp[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    # Barva a tón: rozdíl (původní − dokreslené) na hranici se přenese ven ve dvou měřítkách – hrubý (rozmazaný o 8 px) do 64 px
    # odezní, jemný (zbytek rozmazaný o 2 px) už do 16 px, takže hned u hranice dokreslený les navazuje i v drobných plochách
    raw = orig.astype(np.float32) - canvas[OY:OY + OH, OX:OX + OW]
    coarse = cv2.GaussianBlur(raw, (0, 0), 8)
    fine = cv2.GaussianBlur(raw, (0, 0), 2) - coarse
    out = dist > 0
    canvas += (smooth(1 - dist / 64) * out)[..., None] * coarse[cy, cx] + (smooth(1 - dist / 16) * out)[..., None] * fine[cy, cx]
    if mirror:
        B, y1, y2 = MIRROR['left']
        env = 1 - smooth((np.arange(OY, OY + OH) - y1) / (y2 - y1))
        for x in range(OX - B, OX):
            al = (smooth(1 - (OX - x) / B) * env)[:, None]
            canvas[OY:OY + OH, x] = canvas[OY:OY + OH, x] * (1 - al) + orig[:, OX - 1 - x] * al
        B, x1, x2 = MIRROR['top']
        env = 1 - smooth((np.arange(OX, OX + OW) - x1) / (x2 - x1))
        for y in range(OY - B, OY):
            al = (smooth(1 - (OY - y) / B) * env)[:, None]
            canvas[y, OX:OX + OW] = canvas[y, OX:OX + OW] * (1 - al) + orig[OY - 1 - y, :] * al
    canvas[OY:OY + OH, OX:OX + OW] = orig
    return np.clip(canvas + 0.5, 0, 255).astype(np.uint8)


def load(path):
    return cv2.cvtColor(cv2.imread(path, cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB)


def main(folder, wanted):
    for out, base, raw, fix in JOBS:
        if wanted and out not in wanted: continue
        print(out)
        orig = load(os.path.join(SRC, base + '.png'))
        res = compose(orig, load(os.path.join(folder, raw)), load(os.path.join(folder, 'oprava.png')) if fix else None, fix)
        path = os.path.join(SRC, out + '.png')
        cv2.imwrite(path, cv2.cvtColor(res, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_PNG_COMPRESSION, 9])
        print(f'  {path} ({os.path.getsize(path) / 1e6:.1f} MB)')


if __name__ == '__main__':
    main(sys.argv[1], set(sys.argv[2:]))
