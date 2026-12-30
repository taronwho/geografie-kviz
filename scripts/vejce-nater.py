# Nátěr realistických vajec (docs/sovicka/82-realisticka-vejce.md): nabarvené vejce je přesně přírodní vejce svého druhu, jen v jiné barvě
# a se vzorem. Z hotového icons/hnizdo/vejce-prirodni-<druh>.webp (scripts/hnizdo-art.py) se spočítají masky přebarvení ve stejném rámu
# 512 × 512, takže obrys, velikost i umístění sedí na pixel. Žádné nové obrázky z generátoru, žádné ruční seznamy: bere všechny druhy,
# které přírodní vejce mají, nový druh stačí přidat do hnizdo-art.py a tenhle skript pustit znovu.
#  - vejce-prirodni-<druh>-skorapka.webp: celá skořápka uvnitř tmavého obrysu, průhlednost = kde se přebarví, šeď = stínování pro režim
#    hard-light (128 = přesně zvolená barva, jako u ostatních vajec, viz hlavička scripts/hnizdo-art.py). Vlastní kropení a skvrny
#    vejce zůstanou jemně vidět (SPOT_KEEP). Pro hladký nátěr.
#  - vejce-prirodni-<druh>-podklad.webp: totéž bez kropení a skvrn, hladké stínování pod vzor. Jen u vajec, která nějakou kresbu mají
#    (SPOTTED), ostatní mají pod vzorem stejnou masku skořápky.
# Vnitřní kraj obrysu se hledá paprsky ze středu vejce (720 směrů): nejtmavší místo obrysu a za ním polovina přechodu do skořápky,
# vyhlazené po obvodu, takže tečka u kraje obrys nezvlní. Maska sahá EDGE px do obrysu a stínování tam plynule tmavne, proto kolem
# nátěru nezůstane krémový ani šedý proužek.
# Vzory se pro každý druh zvlášť nevyrábějí, jsou jen jednou: nater-<vzor>.webp (512 × 512) z nakresleného zdroje
# branding/hnizdo/vejce-<tvar>-<vzor>.png (vzor ve více tvarech bere oválný). Vzor leží na obdélníku STD, za krajem vejce pokračuje
# natažený do stran (pattern_layer), takže na žádném druhu nezůstane u obrysu holé místo. Průhlednost = kde vzor je, šeď = jeho vlastní
# kresba (128 = přesně barva vzoru, tmavší obrys perel a květů, světlejší odlesk). Hra ho posadí na obdélník vejce druhu, vystínuje
# maskou skořápky a ořízne jí, aby nic nepřesáhlo obrys (nest-nater.js, src/input.css .hn-vzor).
# Do nest-nater.js mezi značky NATER skript zapíše obdélníky [x0, y0, x1, y1] (x1, y1 za posledním pixelem): skořápky druhu a celé
# samolepky druhu (kvůli lomu skořápky při líhnutí), 1 = vejce má vlastní podklad pod vzor, poloviční šířka otvoru skořápky v tisícinách šířky samolepky. K tomu OVAL = obdélník skořápky obecného
# oválného vejce (nabídka v Tržnici) a KREM = druhy, na kterých krémový hladký nátěr není poznat (CREAM_DE, CREAM_TOO).
# Spuštění: python3 scripts/vejce-nater.py [druh | vzor …]   masky, vzory a tabulka (bez názvů všechno)
#           python3 scripts/vejce-nater.py tabulka    jen přepočítá tabulku v nest-nater.js
#           python3 scripts/vejce-nater.py --check    jen porovná tabulku a přítomnost souborů, nic nezapíše
import glob, os, re, sys
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ART = os.path.join(ROOT, 'icons', 'hnizdo')
SRC = os.path.join(ROOT, 'branding', 'hnizdo')
JS = os.path.join(ROOT, 'nest-nater.js')
UP = 2            # počítá se ve dvojnásobku (1024), výsledek 512
RAYS = 720
RINGS = 256
EDGE = 0.9        # o kolik px (rám 512) maska přesáhne vnitřní kraj obrysu
SPOT_KEEP = 0.55  # kolik z vlastní kresby vejce zůstane pod hladkým nátěrem (0 = nic, 1 = celá)
GLOSS = 2.0       # zesílení odlesků (šeď nad 128)
SPOTTED = 0.006   # podíl plochy s drobnou tmavší kresbou, od kterého má vejce vlastní podklad pod vzor
# Čistá vejce bez kresby, podle kterých se stínuje podklad vajec s kresbou
MODEL = ('sycek', 'kakadu', 'cap', 'blakiston', 'tukan', 'trpaslici')
_model = None
# Vejce s velkými tmavými skvrnami u obrysu (osm běžných ptáků, docs/obrazky/99-novi-bezni-ptaci.md): skvrna, která se obrysu dotýká, by
# kraj masky vtáhla dovnitř. Obrys je po celém obvodu skoro stejně silný, kraj se proto drží jeho obvyklé tloušťky v okolí (±1 px)
EVEN_RIM = ('brhlik', 'postolka', 'straka', 'sojka', 'cervenka', 'stehlik', 'alkoun')
STD = (72, 14, 440, 498)   # obdélník vejce ve vrstvě vzoru (px rámu 512, poměr stran běžného vejce)
STRETCH = 1.04    # o kolik smí být vzor v jednom směru natažený víc než v druhém, zbytek se ořízne (kroužky zůstanou kroužky)
# Vzory, které mají uvnitř vlastní kresbu (obrysy květů, odlesky perel, hrany krystalů): do vrstvy jde i jejich stínování a tenké čáry
DRAWN = {'girlandove', 'perlove', 'krystalove', 'vitrazove', 'pavi'}
LUM = np.array([0.2126, 0.7152, 0.0722], np.float32)
# Krémový nátěr (nest.js EGG_TINTS.kremova) na vejci, které je krémové samo: průměrný rozdíl barvy ΔE (CIE76) přes skořápku pod
# CREAM_DE není na pohled poznat. CREAM_TOO: světlé krémové vejce nad mezí, u kterého nátěr na mobilu také splývá.
LOM_CUT = 0.27   # stejné jako LOM_CUT v hnizdo-art.py a LOM.cut v nest-nater.js
CREAM = (0xf3, 0xe3, 0xc2)
CREAM_DE = 11.0
CREAM_TOO = ('pav',)
OVAL = 'vejce-ovalne-hladke-skorapka'


def art(name):
    return os.path.join(ART, f'{name}.webp')


def species():
    names = (re.match(r'^vejce-prirodni-([a-z0-9]+)\.webp$', os.path.basename(p)) for p in glob.glob(art('vejce-prirodni-*')))
    return sorted(m.group(1) for m in names if m)


def load(path, up=UP):
    im = Image.open(path).convert('RGBA')
    assert im.size == (512, 512), path
    return np.asarray(im.resize((512 * up, 512 * up), Image.BICUBIC) if up > 1 else im).astype(np.float32)


def box(mask):
    ys, xs = np.nonzero(mask)
    return [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]


def smooth_ring(r):
    """Vyhlazení poloměru po obvodu: medián (tečka u kraje) a měkký průměr."""
    n = len(r)
    ext = np.concatenate([r[-20:], r, r[:20]])
    med = np.array([np.median(ext[i + 20 - 7:i + 20 + 8]) for i in range(n)])
    f = np.fft.rfft(med)
    f[24:] = 0
    return np.fft.irfft(f, n)


def inner_edge(lum, alpha, even=False):
    """Střed a poloměr vnitřního kraje tmavého obrysu ve všech směrech (px dvojnásobku)."""
    x0, y0, x1, y1 = box(alpha > 127)
    cx, cy = (x0 + x1 - 1) / 2, (y0 + y1 - 1) / 2
    th = np.arange(RAYS) * 2 * np.pi / RAYS
    q = 0.5
    R = np.arange(0, 270 * UP, q, dtype=np.float32)
    X = (cx + np.cos(th)[:, None] * R[None]).astype(np.float32)
    Y = (cy + np.sin(th)[:, None] * R[None]).astype(np.float32)
    L = cv2.remap(lum, X, Y, cv2.INTER_LINEAR)
    A = cv2.remap(alpha, X, Y, cv2.INTER_LINEAR)
    px = lambda v: int(round(v * UP / q))
    # Nejdřív, jak daleko od kraje samolepky leží střed obrysu (medián), pak přesně v každém směru kousek kolem něj
    out = np.array([np.nonzero(A[i] > 127)[0].max() for i in range(RAYS)])
    first = np.median([out[i] - (out[i] - px(28) + np.argmin(L[i, out[i] - px(28):out[i] - px(3)])) for i in range(RAYS)])
    r = np.empty(RAYS)
    for i in range(RAYS):
        lo, hi = int(out[i] - first - px(6)), int(out[i] - first + px(4))
        j = lo + int(np.argmin(L[i, lo:hi]))
        inner = np.median(L[i, j - px(20):j - px(9)])
        half = (inner + L[i, j]) / 2
        k = j
        while k > j - px(12) and L[i, k] < half: k -= 1
        r[i] = R[k]
    if even:
        # Tloušťka obrysu s krémovým okrajem od kraje samolepky: širší okolí (čtvrtina obvodu) přes medián, odchylka nejvýš 1 px
        rim, n = R[out] - r, 90
        ext = np.concatenate([rim[-n:], rim, rim[:n]])
        usual = np.array([np.median(ext[i:i + 2 * n + 1]) for i in range(RAYS)])
        r = R[out] - np.clip(rim, usual - UP, usual + UP)
    return cx, cy, smooth_ring(r)


def disc(cx, cy, r, shape):
    """Vzdálenost od kraje dovnitř (px dvojnásobku, kladná uvnitř) a souřadnice −1 až 1, směr a podíl cesty ke kraji."""
    Y, X = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
    dx, dy = X - cx, Y - cy
    a = np.mod(np.arctan2(dy, dx), 2 * np.pi) * RAYS / (2 * np.pi)
    i = np.floor(a).astype(int)
    t = a - i
    rim = r[i % RAYS] * (1 - t) + r[(i + 1) % RAYS] * t
    rho = np.hypot(dx, dy)
    # Kolmá vzdálenost: radiální rozdíl krát kosinus sklonu obrysu
    slope = np.gradient(np.concatenate([r[-2:], r, r[:2]]))[2:-2] * RAYS / (2 * np.pi) / r
    s = slope[i % RAYS]
    return (rim - rho) / np.sqrt(1 + s * s), dx / r.max(), dy / r.max(), np.arctan2(dy, dx), rho / rim


def polar(lum, cx, cy, r):
    """Jas skořápky v souřadnicích vejce: řádky = směr od středu (RAYS), sloupce = podíl cesty ke kraji (RINGS)."""
    th = np.arange(RAYS) * 2 * np.pi / RAYS
    # Poslední 3 px před obrysem už patří přechodu do obrysu: bere se místo těsně před nimi
    R = np.minimum(np.linspace(0, 1, RINGS)[None] * r[:, None], r[:, None] - 3 * UP).astype(np.float32)
    return cv2.remap(lum, (cx + np.cos(th)[:, None] * R).astype(np.float32), (cy + np.sin(th)[:, None] * R).astype(np.float32), cv2.INTER_LINEAR)


def model_shade():
    """Hladké stínování skutečné skořápky bez kresby: průměr čistých vajec MODEL v souřadnicích vejce (šeď / střední šeď)."""
    rows = []
    for sp in MODEL:
        a = load(art(f'vejce-prirodni-{sp}'))
        lum = a[..., :3] @ LUM
        p = polar(lum, *inner_edge(lum, a[..., 3]))
        rows.append(p / np.median(p[:, RINGS // 3:]))
    m = np.mean(rows, 0)
    return cv2.GaussianBlur(np.vstack([m[-60:], m, m[:60]]), (0, 0), sigmaX=2, sigmaY=8)[60:-60]


def even_shade(L, dist, u, v, ang, share):
    """Stínování vejce bez jeho kresby: hladký vzor (model_shade) dorovnaný na skutečné světlo vejce nízkou mocninou. Robustně,
    takže kropení a skvrny (tmavé odchylky) skoro neváží. share = podíl cesty ke kraji (0 střed, 1 kraj)."""
    global _model
    if _model is None: _model = model_shade()
    wrap = np.vstack([_model, _model[:1]]).astype(np.float32)
    base = cv2.remap(wrap, (np.clip(share, 0, 1) * (RINGS - 1)).astype(np.float32), (np.mod(ang, 2 * np.pi) * RAYS / (2 * np.pi)).astype(np.float32), cv2.INTER_LINEAR)
    cols = [u ** i * v ** j for i in range(3) for j in range(3 - i)]
    ys, xs = np.nonzero(dist > 4 * UP)
    pick = (ys % 6 == 0) & (xs % 6 == 0)
    M = np.stack([c[ys[pick], xs[pick]] for c in cols], 1).astype(np.float64)
    y = (L / base)[ys[pick], xs[pick]].astype(np.float64)
    w = np.ones_like(y)
    for _ in range(25):
        beta, *_ = np.linalg.lstsq(M * w[:, None], y * w, rcond=None)
        res = y - M @ beta
        s = max(np.median(np.abs(res)), 0.004)
        w = np.where(res < 0, 1 / (1 + (res / (1.2 * s)) ** 2), 1 / (1 + (res / (3 * s)) ** 2))
    return base, (base * sum(c * b for c, b in zip(cols, beta))).astype(np.float32)


def spots(L, inside, dist):
    """Podíl plochy s drobnou tmavší kresbou (kropení, skvrny); ostrá hrana stínu ani hladký přechod se nepočítají."""
    L8 = np.clip(L * 180, 0, 255).astype(np.uint8)
    wide = cv2.medianBlur(L8, 61).astype(np.float32)
    zone = inside & (dist > 14 * UP)
    return float(((L8 < wide * 0.955) & zone).sum() / zone.sum())


def save(shade, weight, name):
    im = np.dstack([shade] * 3 + [weight * 255]).round().clip(0, 255).astype(np.uint8)
    # Zmenšení s barvou váženou průhledností (jinak by u kraje prosákla šeď zpod průhledné plochy); mimo masku zůstane šeď okraje
    small = Image.fromarray(im, 'RGBA').resize((512, 512), Image.BOX)
    small.save(art(name), 'WEBP', quality=96, alpha_quality=100, method=6)
    return os.path.getsize(art(name))


def coat(sp):
    """Masky nátěru druhu; vrátí True, když má vejce vlastní kresbu (a tedy i podklad pod vzor)."""
    a = load(art(f'vejce-prirodni-{sp}'))
    lum = a[..., :3] @ LUM
    cx, cy, r = inner_edge(lum, a[..., 3], sp in EVEN_RIM)
    dist, u, v, ang, share = disc(cx, cy, r, lum.shape)
    weight = np.clip(dist + EDGE * UP + 0.5, 0, 1)
    inside = dist > 0
    ref = np.median(lum[dist > 10 * UP])
    L = lum / ref
    drawn = spots(L, inside, dist)
    spotted = drawn > SPOTTED
    # U samého kraje (přechod do obrysu) platí skutečné stínování, jinak by nátěr končil světlým proužkem
    rim = np.clip(1 - dist / (2.2 * UP), 0, 1)
    # Bílá skořápka nemá kam zesvětlit, odlesk by na barvě zmizel: světlá místa se zvýrazní (GLOSS)
    grey = lambda x: np.clip(128 * np.where(x > 1, 1 + (x - 1) * GLOSS, x), 24, 220)
    if spotted:
        # Pod vzor čisté hladké stínování, pod hladký nátěr skutečné světlo vejce a z jeho kresby jen část
        flat, even = even_shade(L, dist, u, v, ang, share)
        ref2 = np.median(even[dist > 10 * UP])
        flat = flat / np.median(flat[dist > 10 * UP])
        detail = np.clip(L / np.maximum(even, 0.05), 0, 1.12)
        mild = even / ref2 * detail ** SPOT_KEEP
        full, plain = [x * (1 - rim) + np.minimum(x, L / ref2) * rim for x in (mild, flat)]
        size = [save(grey(full), weight, f'vejce-prirodni-{sp}-skorapka'), save(grey(plain), weight, f'vejce-prirodni-{sp}-podklad')]
    else:
        size = [save(grey(L), weight, f'vejce-prirodni-{sp}-skorapka')]
        if os.path.exists(art(f'vejce-prirodni-{sp}-podklad')): os.remove(art(f'vejce-prirodni-{sp}-podklad'))
    print(f'{sp:12s} kresba {drawn * 100:5.2f} % {"podklad" if spotted else "       "} {" + ".join(f"{s / 1024:.0f} kB" for s in size)}')
    return spotted


def sources():
    """Zdroj každého vzoru: { vzor: tvar }, oválný tvar má přednost."""
    out = {}
    for path in sorted(glob.glob(os.path.join(SRC, 'vejce-*-*.png'))):
        m = re.match(r'^vejce-(ovalne|kulate|velke|protahle)-([a-z]+)\.png$', os.path.basename(path))
        if m and m[2] != 'hladke' and (m[2] not in out or m[1] == 'ovalne'): out[m[2]] = m[1]
    return out


def pattern_layer(name, shape):
    """Vrstva vzoru: modrá kresba na šedém vejci → průhlednost a šeď ve standardním obdélníku STD."""
    a = np.asarray(Image.open(os.path.join(SRC, f'vejce-{shape}-{name}.png')).convert('RGB').resize((1024, 1024), Image.LANCZOS)).astype(np.float32)
    lum = a @ LUM
    # Obrys samolepky: souvislé tmavé pozadí od rohu, pak vnitřní kraj obrysu stejně jako u přírodních vajec
    ink = (a.max(axis=2) > 150).astype(np.uint8)
    contours, _ = cv2.findContours(ink, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    alpha = np.zeros((1024, 1024), np.uint8)
    cv2.drawContours(alpha, [cv2.convexHull(max(contours, key=cv2.contourArea))], -1, 255, -1)
    cx, cy, r = inner_edge(lum, alpha.astype(np.float32))
    dist = disc(cx, cy, r, lum.shape)[0]
    blue = a[..., 2] - (a[..., 0] + a[..., 1]) / 2
    core = dist > 6
    top = np.percentile(blue[core & (blue > 60)], 75)
    cover = np.clip((blue / top - 0.12) / 0.5, 0, 1)
    grey = np.full_like(lum, 128)
    if name in DRAWN:
        pure = np.median(lum[core & (blue > 0.9 * top)])
        # Tmavé obrysy a tenké čáry (jen úzké: ostrý stín na skořápce není čára) a bílé odlesky uzavřené v modré
        l8 = lum.clip(0, 255).astype(np.uint8)
        wide = cv2.morphologyEx(l8, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))).astype(np.float32)
        line = np.clip(((wide - lum) / np.maximum(wide, 1) - 0.1) / 0.35, 0, 1)
        solid = cv2.morphologyEx((np.maximum(cover, line) > 0.5).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
        n, labels, stats, _ = cv2.connectedComponentsWithStats(1 - solid, connectivity=4)
        shiny = np.zeros_like(lum)
        for i in range(1, n):
            if stats[i, cv2.CC_STAT_AREA] < 900 and lum[labels == i].mean() > 215: shiny[labels == i] = 1
        cover = np.maximum.reduce([cover, line, cv2.GaussianBlur(shiny, (0, 0), 0.8)])
        ratio = lum / pure
        grey = np.where(ratio < 1, 128 * np.maximum(ratio, 0.2), 128 + 110 * np.clip((lum - pure) / (255 - pure), 0, 1))
        # Čára na holé skořápce (hrany krystalu, olovo vitráže) nemá modrou: barva vzoru, tmavší podle hloubky čáry
        bare = np.clip(1 - blue / (0.3 * top), 0, 1)
        grey = grey * (1 - bare) + bare * np.where(shiny > 0, 235, np.where(lum < 70, 128 * np.maximum(ratio, 0.3), 118))
    # Přenos do STD: obdélník skořápky zdroje na STD, tvar se natáhne nejvýš o STRETCH, zbytek přesahuje a ořízne se. Za krajem
    # skořápky zdroje se vzor bere z jejího kraje (stejný směr od středu), takže pokračuje.
    x0, y0, x1, y1 = box(dist > 0)
    sx, sy = (STD[2] - STD[0]) / (x1 - x0), (STD[3] - STD[1]) / (y1 - y0)
    if sx > sy * STRETCH: sy = sx / STRETCH
    if sy > sx * STRETCH: sx = sy / STRETCH
    Y, X = np.mgrid[0:1024, 0:1024].astype(np.float32)
    ux = ((X + 0.5) / 2 - (STD[0] + STD[2]) / 2) / sx + (x0 + x1) / 2 - 0.5
    uy = ((Y + 0.5) / 2 - (STD[1] + STD[3]) / 2) / sy + (y0 + y1) / 2 - 0.5
    dx, dy = ux - cx, uy - cy
    rho = np.hypot(dx, dy)
    rim = np.interp(np.mod(np.arctan2(dy, dx), 2 * np.pi), np.arange(RAYS + 1) * 2 * np.pi / RAYS, np.append(r, r[0])) - 5
    k = np.minimum(1, rim / np.maximum(rho, 1)).astype(np.float32)
    grab = lambda m: cv2.remap(m.astype(np.float32), cx + dx.astype(np.float32) * k, cy + dy.astype(np.float32) * k, cv2.INTER_LINEAR)
    im = np.dstack([grab(grey)] * 3 + [grab(cover) * 255]).round().clip(0, 255).astype(np.uint8)
    im = Image.fromarray(im, 'RGBA').resize((512, 512), Image.BOX)
    im.save(art(f'nater-{name}'), 'WEBP', quality=80 if name in DRAWN else 20, alpha_quality=90, method=6)
    print(f'{name:14s} z tvaru {shape:9s} {os.path.getsize(art(f"nater-{name}")) / 1024:.0f} kB')


def alpha_box(path, level=127):
    return box(np.asarray(Image.open(path).convert('RGBA'))[..., 3] > level)


def half(sp):
    """Poloviční šířka otvoru skořápky po vylíhnutí v tisícinách šířky samolepky (hnizdo-art.py themed_shells, LOM_CUT)."""
    m = np.asarray(Image.open(art(f'vejce-prirodni-{sp}')).convert('RGBA'))[..., 3] > 127
    x0, y0, x1, y1 = box(m)
    row = np.nonzero(m[int(y0 + LOM_CUT * (y1 - y0))])[0]
    return round((row.max() - row.min()) / 2 / (x1 - x0) * 1000)


def table():
    eggs = {}
    for sp in species():
        shell = art(f'vejce-prirodni-{sp}-skorapka')
        if not os.path.exists(shell): sys.exit(f'{sp}: chybí maska nátěru, spusť python3 scripts/vejce-nater.py {sp}')
        eggs[sp] = [*alpha_box(shell), *alpha_box(art(f'vejce-prirodni-{sp}')), int(os.path.exists(art(f'vejce-prirodni-{sp}-podklad'))), half(sp)]
    return eggs


def cream_diff(sp):
    """Průměrné ΔE mezi přírodním vejcem a stejným vejcem s krémovým hladkým nátěrem (hard-light jako .hn-tint)."""
    egg = np.asarray(Image.open(art(f'vejce-prirodni-{sp}')).convert('RGBA')).astype(np.float32) / 255
    coat_ = np.asarray(Image.open(art(f'vejce-prirodni-{sp}-skorapka')).convert('RGBA')).astype(np.float32) / 255
    shade, base = coat_[..., :3], np.array(CREAM, np.float32) / 255
    paint = np.where(shade <= 0.5, 2 * shade * base, 1 - 2 * (1 - shade) * (1 - base)).astype(np.float32)
    lab = lambda x: cv2.cvtColor(x.astype(np.float32), cv2.COLOR_RGB2LAB)
    diff = np.linalg.norm(lab(egg[..., :3]) - lab(paint), axis=2)
    return float(diff[coat_[..., 3] > 0.98].mean())


def creams():
    return [sp for sp in species() if sp in CREAM_TOO or cream_diff(sp) < CREAM_DE]


def block(eggs):
    rows = ',\n'.join(f"        {k}: [{', '.join(map(str, v))}]" for k, v in eggs.items())
    return '\n'.join(['    // NATER-START (scripts/vejce-nater.py, neupravovat ručně)', '    const EGGS = {', rows, '    };',
                      f"    const STD = [{', '.join(map(str, STD))}];", f"    const OVAL = [{', '.join(map(str, alpha_box(art(OVAL))))}];",
                      f"    const KREM = [{', '.join(repr(sp) for sp in creams())}];", '    // NATER-KONEC'])


def main(args):
    check = '--check' in args
    wanted = [x for x in args if not x.startswith('--')]
    if not check:
        for sp in species():
            if not wanted or sp in wanted: coat(sp)
        for name, shape in sources().items():
            if not wanted or name in wanted: pattern_layer(name, shape)
    text = open(JS, encoding='utf-8').read()
    pattern = re.compile(r'    // NATER-START.*?    // NATER-KONEC', re.S)
    assert pattern.search(text), 'v nest-nater.js chybí značky NATER-START a NATER-KONEC'
    eggs = table()
    missing = [name for name in sources() if not os.path.exists(art(f'nater-{name}'))]
    if missing: sys.exit(f'chybí vrstvy vzorů: {", ".join(missing)}')
    new = pattern.sub(lambda m: block(eggs), text)
    print(f'{len(eggs)} druhů, {len(sources())} vzorů')
    if new == text: print('tabulka sedí')
    elif check: sys.exit('tabulka v nest-nater.js neodpovídá obrázkům: spusť python3 scripts/vejce-nater.py')
    else:
        open(JS, 'w', encoding='utf-8').write(new)
        print('zapsáno do nest-nater.js')


if __name__ == '__main__':
    main(sys.argv[1:])
