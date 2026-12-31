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
EDGE_OF = {'dlask': 1.1, 'brkoslav': 1.1, 'kralicek': 1.1, 'krivka': 1.1, 'kane': 1.1, 'zluva': 1.1, 'spacek': 1.1, 'strizlik': 1.1}   # plošší spodek vejce: při 0,9 zasáhl měkký přechod do kraje
SPOT_KEEP = 0.55  # kolik z vlastní kresby vejce zůstane pod hladkým nátěrem (0 = nic, 1 = celá)
GLOSS = 2.0       # zesílení odlesků (šeď nad 128)
SPOTTED = 0.006   # podíl plochy s drobnou tmavší kresbou, od kterého má vejce vlastní podklad pod vzor
# Čistá vejce bez kresby, podle kterých se stínuje podklad vajec s kresbou
MODEL = ('sycek', 'kakadu', 'cap', 'blakiston', 'tukan', 'trpaslici')
_model = None
# Vejce s velkými tmavými skvrnami u obrysu (osm běžných ptáků, docs/obrazky/99-novi-bezni-ptaci.md): skvrna, která se obrysu dotýká, by
# kraj masky vtáhla dovnitř. Obrys je po celém obvodu skoro stejně silný, kraj se proto drží jeho obvyklé tloušťky v okolí (±1 px)
EVEN_RIM = ('brhlik', 'postolka', 'straka', 'sojka', 'cervenka', 'stehlik', 'alkoun', 'tlustozoby', 'kulik',
            'brkoslav', 'kralicek', 'krivka', 'kane', 'zluva', 'spacek', 'strizlik',
            'vrabec', 'krkavec', 'vlhovec', 'havran', 'uzovka', 'cizek', 'dlask')
STD = (72, 14, 440, 498)   # obdélník vejce ve vrstvě vzoru (px rámu 512, poměr stran běžného vejce)
# Malované listy vzorů po čtyřech (30. 12. 2026, docs/obrazky/147-malovane-vzory.md), políčka po řádcích
LISTY = ('kvetinove girlandove listkove srdickove', 'hvezdickove hvezdne klikate kosoctverne', 'krajkove kropenate krystalove mandalove',
         'mesicni mramorovane mrazive pavi', 'perlove plamenove pruhovane puntikate', 'spiralove vejirove vitrazove vlnkovane',
         'cisarske emailove zilkovane draci', 'motyli alebrije koralove kolibrici', 'polarni artdeco perske fenixove',
         'mapove vavrinove sovi hudebni', 'ctyrlistkove vesmirne supinove soukolove', 'goticke chemicke filmove hodovni',
         'mineralove sportovni malirske praporkove', 'knizni pirkove lisci ohnostrojove')
COLORED = 7       # od tohoto listu jsou vzory v plných barvách (nest-vzory.js COLORED): barva vejce mění jen skořápku pod nimi
WRAP = 0.75       # jak moc se plochá malba obtočí kolem oblého vejce (0 = vůbec, 1 = jako koule)
RAW = ()          # vzory, u kterých se tón měkkého kraje nedopočítává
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
        # Tloušťka obrysu s krémovým okrajem od kraje samolepky: širší okolí (čtvrtina obvodu), skvrny tloušťku jen přidávají, odchylka nejvýš 1 px
        rim, n = R[out] - r, 90
        ext = np.concatenate([rim[-n:], rim, rim[:n]])
        usual = np.array([np.percentile(ext[i:i + 2 * n + 1], 35) for i in range(RAYS)])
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


def glaze(ang, share):
    """Světlo na lesklém nabarveném vejci (30. 12. 2026, přání uživatele: víc do prostoru). Vejce jako oblé těleso: hlavní světlo zleva
    shora, stín vpravo dole, za ním odražené světlo u kraje a dva odlesky glazury. Vrací šeď vrstvy (128 = přesně zvolená barva)."""
    rho = np.clip(share, 0, 1) * 0.985
    n = np.dstack([np.cos(ang) * rho, np.sin(ang) * rho, np.sqrt(1 - rho ** 2)])
    unit = lambda x: np.array(x, np.float32) / np.linalg.norm(x)
    key, back = unit([-0.5, -0.62, 0.72]), unit([0.72, 0.62, 0.05])
    d = np.clip((n @ key + 0.18) / 1.18, 0, 1)
    body = 0.47 + 0.64 * d ** 1.1
    bounce = 0.16 * np.clip(n @ back - 0.55, 0, 1) / 0.45 * (1 - d)
    half = unit(key + unit([0, 0, 1]))
    shine = 0.24 * np.clip(n @ half, 0, 1) ** 16 + 0.42 * np.clip((n @ half - 0.982) / 0.012, 0, 1) ** 1.5
    return 128 * (body + bounce) + 110 * shine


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
    weight = np.clip(dist + EDGE_OF.get(sp, EDGE) * UP + 0.5, 0, 1)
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
        light = glaze(ang, share)
        grain = np.clip(full / np.maximum(plain, 0.05) * np.median(plain[inside] / full[inside]), 0.35, 1.06)
        size = [save(np.clip(light * grain, 24, 236), weight, f'vejce-prirodni-{sp}-skorapka'), save(np.clip(light, 24, 236), weight, f'vejce-prirodni-{sp}-podklad')]
    else:
        # Póry a jemná zrnitost skutečné skořápky (jen drobná struktura, světlo dává glaze)
        grain = np.clip(L / np.maximum(cv2.GaussianBlur(L, (0, 0), 9 * UP), 0.05), 0.8, 1.08)
        size = [save(np.clip(glaze(ang, share) * (grain * (1 - rim) + rim), 24, 236), weight, f'vejce-prirodni-{sp}-skorapka')]
        if os.path.exists(art(f'vejce-prirodni-{sp}-podklad')): os.remove(art(f'vejce-prirodni-{sp}-podklad'))
    print(f'{sp:12s} kresba {drawn * 100:5.2f} % {"podklad" if spotted else "       "} {" + ".join(f"{s / 1024:.0f} kB" for s in size)}')
    return spotted


def sources():
    """Zdroj každého vzoru: { vzor: (list, políčko 0 až 3) }."""
    return {name: (n + 1, k) for n, row in enumerate(LISTY) for k, name in enumerate(row.split())}


def pattern_layer(name, place):
    """Vrstva vzoru: modrá malba na plochém šedém vejci (branding/hnizdo/vzory-vajec-<list>.png, 2 × 2) → průhlednost a šeď ve
    standardním obdélníku STD. Střední modrá = přesně barva vzoru (128), tmavé kontury tmavší, světlé tahy a bílá světlejší. Malba je
    plochá, proto se tu obtočí kolem oblého vejce: uprostřed je větší, ke krajům se zužuje (WRAP)."""
    sheet, k = place
    a = np.asarray(Image.open(os.path.join(SRC, f'vzory-vajec-{sheet}.png')).convert('RGB')).astype(np.float32)
    h, w = a.shape[0] // 2, a.shape[1] // 2
    a = a[k // 2 * h:(k // 2 + 1) * h, k % 2 * w:(k % 2 + 1) * w]
    body = cv2.morphologyEx((a.min(axis=2) < 215).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    hull = cv2.convexHull(max(cv2.findContours(body, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea))
    egg = np.zeros((h, w), np.uint8)
    cv2.drawContours(egg, [hull], -1, 1, -1)
    x0, y0, x1, y1 = box(egg > 0)
    lum = a @ LUM
    sat = a.max(axis=2) - a.min(axis=2)
    inner = cv2.erode(egg, np.ones((7, 7), np.uint8)) > 0
    plain = inner & (sat < 14) & (lum > 120) & (lum < 200)
    shell = np.median(a[plain], axis=0)
    diff = np.linalg.norm(a - shell, axis=2)
    cover = np.clip((diff - 16) / 44, 0, 1) * inner
    if sheet >= COLORED:
        # Plná barva: z měkkého kraje se odečte šedá skořápka, ať vzor na jiné barvě vejce nemá šedý lem
        c = np.maximum(cover, 0.12)[..., None]
        tone = np.clip((a - shell * (1 - c)) / c, 0, 255)
        weak = ((cover < 0.35) & (cover > 0)).astype(np.uint8)
        tone = cv2.inpaint(tone.astype(np.uint8), weak, 2, cv2.INPAINT_TELEA).astype(np.float32)
        tone = np.where((cover <= 0)[..., None], 128, tone)
        return bend(name, sheet, tone, cover, hull, (x0, y0, x1, y1))
    solid = cover > 0.95
    # Polotóny malby: temná kontura (2 %) na 40, střední modrá na 128, bílá na 244
    low, mid = np.percentile(lum[solid], 3), np.percentile(lum[solid], 46)
    grey = np.interp(lum, [low, mid, 165, 250], [44, 122, 186, 246])
    # Měkký kraj malby se míchá se šedou skořápkou: tón se bere z plné malby vedle
    fill = cv2.inpaint(grey.clip(0, 255).astype(np.uint8), ((cover > 0.02) & (cover < 0.8)).astype(np.uint8), 2, cv2.INPAINT_TELEA) if name not in RAW else grey
    grey = np.where(cover < 0.8, fill, grey)
    grey = np.where(cover <= 0.02, 122, grey)
    return bend(name, sheet, np.dstack([grey] * 3), cover, hull, (x0, y0, x1, y1))


def bend(name, sheet, tone, cover, hull, egg):
    """Obtočí plochou malbu kolem oblého vejce a uloží vrstvu vzoru."""
    x0, y0, x1, y1 = egg
    # Obtočení: bod cíle v podílu cesty ke kraji (0 střed, 1 kraj) → bod malby
    sx, sy = (x1 - x0) / (STD[2] - STD[0]), (y1 - y0) / (STD[3] - STD[1])
    Y, X = np.mgrid[0:1024, 0:1024].astype(np.float32)
    dx, dy = ((X + 0.5) / 2 - (STD[0] + STD[2]) / 2) * sx, ((Y + 0.5) / 2 - (STD[1] + STD[3]) / 2) * sy
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    pts = hull[:, 0].astype(np.float32) - [cx, cy]
    th = np.mod(np.arctan2(pts[:, 1], pts[:, 0]), 2 * np.pi)
    order = np.argsort(th)
    rim = np.interp(np.mod(np.arctan2(dy, dx), 2 * np.pi), th[order], np.hypot(pts[:, 0], pts[:, 1])[order], period=2 * np.pi)
    rho = np.hypot(dx, dy) / rim
    bent = np.where(rho < 1, np.arcsin(np.clip(rho, 0, 1) * 0.985) / np.arcsin(0.985), rho)
    k_ = np.where(rho > 1e-4, (rho * (1 - WRAP) + bent * WRAP) / np.maximum(rho, 1e-4), 1)
    k_ = np.minimum(k_, 0.985 / np.maximum(rho, 1e-4))
    grab = lambda m: cv2.remap(m.astype(np.float32), (cx + dx * k_).astype(np.float32), (cy + dy * k_).astype(np.float32), cv2.INTER_CUBIC)
    im = np.dstack([grab(tone[..., i]) for i in range(3)] + [grab(cover) * 255]).round().clip(0, 255).astype(np.uint8)
    im = Image.fromarray(im, 'RGBA').resize((512, 512), Image.BOX)
    im.save(art(f'nater-{name}'), 'WEBP', quality=74 if sheet >= COLORED else 62, alpha_quality=55, method=6)
    print(f'{name:14s} list {sheet}  {os.path.getsize(art(f"nater-{name}")) / 1024:.0f} kB')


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
