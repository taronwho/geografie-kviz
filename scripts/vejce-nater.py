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
# Vzory se pro druhy nevyrábějí: hra vezme průhlednost masky vzoru (vejce-<tvar>-<vzor>-vzor.webp), posadí ji na obdélník vejce druhu
# a ořízne maskou skořápky (nest-nater.js). K tomu skript zapíše do nest-nater.js mezi značky NATER obdélníky [x0, y0, x1, y1]
# (x1, y1 za posledním pixelem): skořápky druhu, celé samolepky druhu (kvůli lomu skořápky při líhnutí) a skořápky zdroje vzoru.
# Spuštění: python3 scripts/vejce-nater.py [druh …]   masky a tabulka (bez druhů všechny)
#           python3 scripts/vejce-nater.py --check    jen porovná tabulku a přítomnost souborů, nic nezapíše
import glob, os, re, sys
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ART = os.path.join(ROOT, 'icons', 'hnizdo')
JS = os.path.join(ROOT, 'nest-nater.js')
UP = 2            # počítá se ve dvojnásobku (1024), výsledek 512
RAYS = 720
EDGE = 0.9        # o kolik px (rám 512) maska přesáhne vnitřní kraj obrysu
SPOT_KEEP = 0.55  # kolik z vlastní kresby vejce zůstane pod hladkým nátěrem (0 = nic, 1 = celá)
SPOTTED = 0.006   # podíl plochy s drobnou tmavší kresbou, od kterého má vejce vlastní podklad pod vzor
LUM = np.array([0.2126, 0.7152, 0.0722], np.float32)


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


def inner_edge(lum, alpha):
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
    return cx, cy, smooth_ring(r)


def disc(cx, cy, r, shape):
    """Vzdálenost od kraje dovnitř (px dvojnásobku, kladná uvnitř) a souřadnice −1 až 1 podle obrysu."""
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
    return (rim - rho) / np.sqrt(1 + s * s), dx / r.max(), dy / r.max(), np.arctan2(dy, dx)


def even_shade(L, inside, dist, u, v, ang):
    """Hladké stínování skořápky bez kresby: robustní proložení (tmavé odchylky = kropení a skvrny skoro neváží)."""
    d = np.clip(dist, 0, None) / UP
    cols = [u ** i * v ** j for i in range(6) for j in range(6 - i)]
    cols += [np.exp(-d / k) * f for k in (3.0, 9.0) for f in (np.ones_like(u), np.cos(ang), np.sin(ang), np.cos(2 * ang), np.sin(2 * ang))]
    ys, xs = np.nonzero(inside)
    pick = (ys % 6 == 0) & (xs % 6 == 0)
    M = np.stack([c[ys[pick], xs[pick]] for c in cols], 1).astype(np.float64)
    y = L[ys[pick], xs[pick]].astype(np.float64)
    w = np.ones_like(y)
    for _ in range(25):
        beta, *_ = np.linalg.lstsq(M * w[:, None], y * w, rcond=None)
        res = y - M @ beta
        s = max(np.median(np.abs(res)), 0.004)
        w = np.where(res < 0, 1 / (1 + (res / (1.2 * s)) ** 2), 1 / (1 + (res / (6 * s)) ** 2))
    return sum(c * b for c, b in zip(cols, beta)).astype(np.float32)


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
    small.save(art(name), 'WEBP', quality=90, alpha_quality=100, method=6)
    return os.path.getsize(art(name))


def coat(sp):
    """Masky nátěru druhu; vrátí True, když má vejce vlastní kresbu (a tedy i podklad pod vzor)."""
    a = load(art(f'vejce-prirodni-{sp}'))
    lum = a[..., :3] @ LUM
    cx, cy, r = inner_edge(lum, a[..., 3])
    dist, u, v, ang = disc(cx, cy, r, lum.shape)
    weight = np.clip(dist + EDGE * UP + 0.5, 0, 1)
    inside = dist > 0
    ref = np.median(lum[dist > 10 * UP])
    L = lum / ref
    share = spots(L, inside, dist)
    spotted = share > SPOTTED
    # U samého kraje (přechod do obrysu) platí skutečné stínování, jinak by nátěr končil světlým proužkem
    rim = np.clip(1 - dist / (2.2 * UP), 0, 1)
    grey = lambda x: np.clip(128 * x, 24, 255)
    if spotted:
        even = even_shade(L, inside, dist, u, v, ang)
        ref2 = np.median(even[dist > 10 * UP])
        flat = even / ref2
        detail = np.clip(L / np.maximum(even, 0.05), 0, 1.12)
        mild = flat * detail ** SPOT_KEEP
        full, plain = [x * (1 - rim) + np.minimum(x, L / ref2) * rim for x in (mild, flat)]
        size = [save(grey(full), weight, f'vejce-prirodni-{sp}-skorapka'), save(grey(plain), weight, f'vejce-prirodni-{sp}-podklad')]
    else:
        size = [save(grey(L), weight, f'vejce-prirodni-{sp}-skorapka')]
        if os.path.exists(art(f'vejce-prirodni-{sp}-podklad')): os.remove(art(f'vejce-prirodni-{sp}-podklad'))
    print(f'{sp:12s} kresba {share * 100:5.2f} % {"podklad" if spotted else "       "} {" + ".join(f"{s / 1024:.0f} kB" for s in size)}')
    return spotted


def alpha_box(path, level=127):
    return box(np.asarray(Image.open(path).convert('RGBA'))[..., 3] > level)


def table():
    eggs = {}
    for sp in species():
        shell = art(f'vejce-prirodni-{sp}-skorapka')
        if not os.path.exists(shell): sys.exit(f'{sp}: chybí maska nátěru, spusť python3 scripts/vejce-nater.py {sp}')
        eggs[sp] = [*alpha_box(shell), *alpha_box(art(f'vejce-prirodni-{sp}')), int(os.path.exists(art(f'vejce-prirodni-{sp}-podklad')))]
    shapes = {}
    for path in sorted(glob.glob(art('vejce-*-vzor'))):
        name = os.path.basename(path)[len('vejce-'):-len('-vzor.webp')]
        shapes[name] = alpha_box(art(f'vejce-{name}-skorapka'))
    return eggs, shapes


def block(eggs, shapes):
    rows = lambda data: ',\n'.join(f"        '{k}': [{', '.join(map(str, v))}]" if '-' in k else f"        {k}: [{', '.join(map(str, v))}]" for k, v in data.items())
    return '\n'.join(['    // NATER-START (scripts/vejce-nater.py, neupravovat ručně)', '    const EGGS = {', rows(eggs), '    };',
                      '    const SOURCES = {', rows(shapes), '    };', '    // NATER-KONEC'])


def main(args):
    check = '--check' in args
    wanted = [x for x in args if not x.startswith('--')]
    if not check:
        for sp in species():
            if not wanted or sp in wanted: coat(sp)
    text = open(JS, encoding='utf-8').read()
    pattern = re.compile(r'    // NATER-START.*?    // NATER-KONEC', re.S)
    assert pattern.search(text), 'v nest-nater.js chybí značky NATER-START a NATER-KONEC'
    eggs, shapes = table()
    new = pattern.sub(lambda m: block(eggs, shapes), text)
    print(f'{len(eggs)} druhů, {len(shapes)} vzorů')
    if new == text: print('tabulka sedí')
    elif check: sys.exit('tabulka v nest-nater.js neodpovídá obrázkům: spusť python3 scripts/vejce-nater.py')
    else:
        open(JS, 'w', encoding='utf-8').write(new)
        print('zapsáno do nest-nater.js')


if __name__ == '__main__':
    main(sys.argv[1:])
