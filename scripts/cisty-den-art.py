# Čistý den – obrázky oslavy (cisty-den-anim.js, docs/obrazky/89-cisty-den.md): zdroje z generátoru v branding/cisty-den/
# → icons/cisty-den/*.webp.
# - Mudrlant v letu (samolepka s krémovým okrajem na tmavém #2d3034): vyříznutí přes scripts/topic-icons.py cut().
# - Archy předmětů na tmavém pozadí (obálky, vánoční ozdoby, kraslice, mraky): vyříznutí bez hala přes scripts/hadej-vzhled-art.py
#   cutout(), pak rozdělení na jednotlivé předměty (souvislé oblasti zleva doprava) a ořez.
# - Otevřená obálka má navíc přední kapsu zvlášť (obalka-predek): jen to, co leží pod horní čarou bočních chlopní a spodní chlopně,
#   aby dopis mohl vyjet z obálky (vrstvy: obálka, dopis, kapsa).
# - Les (tmavé stromy na bílém pozadí): bílé pozadí souvislé s horním okrajem zmizí, okraj se dopočítá k tmavému obrysu (bez světlého lemu).
# - Padáky (tři vrchlíky na archu) a dárky (arch na barvu: zavřený, otevřená krabice, víko): dárek ve třech vrstvách na stejném plátně
#   (zavřený, otevřená krabice dole uprostřed těla dárku, víko = horní část zavřeného dárku až po spodní čáru víka), aby se kryly.
# Spuštění: python3 scripts/cisty-den-art.py   (Pillow, numpy, opencv; výsledek je pokaždé stejný)
import importlib.util, os
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'branding', 'cisty-den')
OUT = os.path.join(ROOT, 'icons', 'cisty-den')


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, 'scripts', file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


icons = load('topic_icons', 'topic-icons.py')
hadej = load('hadej_vzhled_art', 'hadej-vzhled-art.py')


def save(im, name, width=None, height=None, quality=84):
    if width and im.width != width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    if height and im.height != height:
        im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    path = os.path.join(OUT, f'{name}.webp')
    im.save(path, 'WEBP', quality=quality, method=6, alpha_quality=90)
    print(f'{name}: {im.size[0]} × {im.size[1]}, {os.path.getsize(path) // 1024} kB')
    return im


def pieces(im, count):
    # Předměty archu zleva doprava: sloupce s neprůhlednými pixely rozdělené mezerou (aspoň 12 px bez obsahu)
    alpha = np.asarray(im.getchannel('A')) > 8
    cols = alpha.any(axis=0)
    spans, start, gap = [], None, 0
    for x, on in enumerate(cols):
        if on:
            if start is None:
                start = x
            gap = 0
        elif start is not None:
            gap += 1
            if gap >= 12:
                spans.append((start, x - gap + 1))
                start, gap = None, 0
    if start is not None:
        spans.append((start, len(cols)))
    spans = sorted(spans, key=lambda s: s[1] - s[0], reverse=True)[:count]
    spans.sort()
    assert len(spans) == count, f'čekáno {count} předmětů, nalezeno {len(spans)}'
    return [hadej.trim(im.crop((x0, 0, x1, im.height)), 2) for x0, x1 in spans]


def holes(im, a, tol=22, min_area=25):
    # Uzavřené díry barvy pozadí uvnitř předmětu (očko vánoční ozdoby), které cutout() nechá, protože nesouvisí s okrajem obrázku:
    # díra zprůhlední a pásmo 3 px kolem ní dostane průhlednost podle polohy na přímce pozadí → tmavě vínový obrys (jako cutout)
    a = a.astype(np.float32)
    border = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    near = (np.sqrt(((a - bg) ** 2).sum(axis=2)) < tol).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(near, connectivity=4)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    hole = np.zeros(near.shape, bool)
    for i in range(1, n):
        if i not in edge and stats[i, cv2.CC_STAT_AREA] >= min_area:
            hole |= lab == i
    if not hole.any():
        return im
    out = np.asarray(im).astype(np.float32).copy()
    ring = (cv2.dilate(hole.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) > 0) & ~hole
    r, g = a[..., 0], a[..., 1]
    maroon = ~hole & (r - g > 30) & (a.mean(axis=2) < 120)
    O = np.median(a[maroon], axis=0)
    d = O - bg
    t = np.clip(((a - bg) * d).sum(axis=2) / float((d * d).sum()), 0, 1)
    soft = ring & (t < 0.95) & ~maroon
    out[hole, 3] = 0
    out[soft, 3] = np.minimum(out[soft, 3], t[soft] * 255)
    out[soft, :3] = O
    return Image.fromarray(out.round().astype(np.uint8), 'RGBA')


def sheet(name, fill=True):
    # fill=False: bez zprůhlednění uzavřených děr (tmavé dno otevřené krabice má skoro barvu pozadí, ale díra to není)
    a = np.asarray(Image.open(os.path.join(SRC, f'{name}.jpg')).convert('RGB'))
    return holes(hadej.cutout(a), a) if fill else hadej.cutout(a)


def owl():
    im = icons.cut(os.path.join(SRC, 'mudrlant-leti.jpg'), 'mudrlant-leti')
    save(im, 'mudrlant-leti', 360, quality=86)


def envelopes():
    closed, opened = pieces(sheet('obalky'), 2)
    # Stejná šířka obou obálek (zavřená je jen o pár px užší), aby se při otevření nepohnuly
    width = 440
    save(closed, 'obalka-zavrena', width, quality=86)
    opened = save(opened, 'obalka-otevrena', width, quality=86)
    # Přední kapsa: v každém sloupci první tmavě vínová čára pod pantem chlopně (horní hrana bočních chlopní a oblouk spodní chlopně).
    # Pant je na 20 % výšky otevřené obálky, kapsa končí nejníž v 64 %; čára patří ke kapse (maska začíná na jejím horním okraji).
    a = np.asarray(opened.convert('RGBA')).astype(np.int32)
    h, w = a.shape[:2]
    r, g = a[..., 0], a[..., 1]
    maroon = (r - g > 30) & (a[..., :3].mean(axis=2) < 120) & (a[..., 3] > 128)
    # Hledá se od 30 % výšky. Šikmý obrys zvednuté chlopně končí nad pantem (39 %): běh čáry, který skončí výš, se přeskočí.
    start, hinge, low = int(h * 0.30), int(h * 0.385), int(h * 0.68)
    top = np.full(w, hinge, np.int32)
    for x in range(w):
        col = maroon[start:low, x]
        y = 0
        while y < len(col):
            if not col[y]:
                y += 1
                continue
            end = y
            while end < len(col) and col[end]:
                end += 1
            if start + end > hinge:
                top[x] = start + y
                break
            y = end
    # Okraje obálky (svislý obrys) nemají čáru kapsy: tam kapsa začíná pod pantem. Medián přes 7 sloupců srovná zoubky JPEG.
    k = 7
    padded = np.pad(top, k // 2, mode='edge')
    top = np.array([int(np.median(padded[i:i + k])) for i in range(w)])
    yy = np.arange(h)[:, None]
    front = (yy >= top[None, :] - 1)
    out = a.copy()
    out[..., 3] = np.where(front, a[..., 3], 0)
    save(Image.fromarray(out.astype(np.uint8), 'RGBA'), 'obalka-predek', quality=86)
    # Podíly pro CSS a JS: kde začíná zavřená obálka v rámečku otevřené (zarovnané dole) a nejnižší bod čáry kapsy
    ch = closed.height * width / closed.width
    print(f'  rámeček obálky {w} × {h}: zavřená od {1 - ch / h:.3f} výšky, pant {hinge / h:.2f}, kapsa nejníž {top[w // 4: 3 * w // 4].max() / h:.3f}, uprostřed {top[w // 2] / h:.3f}')


def ornaments():
    for im, name in zip(pieces(sheet('ozdoby'), 4), ['ozdoba-cervena', 'ozdoba-zlata', 'ozdoba-modra', 'ozdoba-hvezda']):
        save(im, name, height=168, quality=86)


def eggs():
    for im, name in zip(pieces(sheet('kraslice'), 4), ['kraslice-cervena', 'kraslice-zluta', 'kraslice-modra', 'kraslice-zelena']):
        save(im, name, height=176, quality=86)


def clouds():
    for im, name in zip(pieces(sheet('mraky'), 2), ['mrak-velky', 'mrak-maly']):
        save(im, name, width=300, quality=86)


def forest():
    # Bílé pozadí souvislé s horním okrajem; pásmo kolem obrysu: poloha na přímce bílá → tmavý obrys (O) dává průhlednost, barva = O
    a = np.asarray(Image.open(os.path.join(SRC, 'les.jpg')).convert('RGB')).astype(np.float32)
    H, W, _ = a.shape
    bg = np.median(a[:8].reshape(-1, 3), axis=0)
    dist = np.sqrt(((a - bg) ** 2).sum(axis=2))
    near = (dist < 30).astype(np.uint8)
    _, lab = cv2.connectedComponents(near, connectivity=4)
    top_labels = set(np.unique(lab[0])) - {0}
    outside = np.isin(lab, list(top_labels)) & (near > 0)
    band = 4
    grown = cv2.dilate(outside.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * band + 1, 2 * band + 1))) > 0
    ring = grown & ~outside
    wide = cv2.dilate(outside.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))) > 0
    dark = wide & ~outside & (a.mean(axis=2) < 70)
    O = np.median(a[dark], axis=0)
    d = O - bg
    t = ((a - bg) * d).sum(axis=2) / float((d * d).sum())
    alpha = np.ones((H, W), np.float32)
    alpha[outside] = 0
    alpha[ring] = np.clip(t[ring], 0, 1)
    rgb = a.copy()
    soft = ring & (alpha < 0.98)
    rgb[soft] = O
    alpha[ring & (alpha < 0.1)] = 0
    im = Image.fromarray(np.dstack([rgb, alpha * 255]).clip(0, 255).round().astype(np.uint8), 'RGBA')
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    im = im.crop((0, max(0, y0 - 2), W, H))
    save(im, 'les', width=1200, quality=80)


def chutes():
    for im, name in zip(pieces(sheet('padaky'), 3), ['padak-cerveny', 'padak-zluty', 'padak-modry']):
        save(im, name, width=280, quality=86)


def gifts(width=220):
    # Víko: v sloupcích přesahu víka těsně vedle těla dárku poslední neprůhledný řádek víka (spodní hrana jeho obrysu); čára pokračuje
    # přes tělo ve stejné výšce, víko je všechno nad ní. Otevřená krabice (prostřední předmět) má šířku těla a stojí dole uprostřed.
    for color in ['cerveny', 'zeleny', 'modry']:
        closed, opened, _ = pieces(sheet(f'darek-{color}', fill=False), 3)
        a = np.asarray(closed).copy()
        h, w = a.shape[:2]
        solid = a[..., 3] > 128
        xs = np.where(solid[int(h * 0.8)])[0]
        bx0, bx1 = int(xs.min()), int(xs.max())
        top = int(h * 0.6)
        ends = []
        for x in list(range(max(0, bx0 - 8), bx0 - 1)) + list(range(bx1 + 2, min(w, bx1 + 9))):
            rows = np.where(solid[:top, x])[0]
            if len(rows):
                ends.append(int(rows.max()))
        cut = int(np.median(ends)) + 1
        lid = a.copy()
        lid[cut:, :, 3] = 0
        body = bx1 - bx0 + 1
        scale = body / opened.width
        box = opened.resize((body, round(opened.height * scale)), Image.LANCZOS)
        open_canvas = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        open_canvas.alpha_composite(box, (bx0, h - box.height))
        save(closed, f'darek-{color}-zavreny', width, quality=86)
        save(open_canvas, f'darek-{color}-otevreny', width, quality=86)
        save(Image.fromarray(lid, 'RGBA'), f'darek-{color}-viko', width, quality=86)
        print(f'  plátno {w} × {h}, tělo {bx0}–{bx1}, víko po řádek {cut} ({cut / h:.3f}), krabice {box.width} × {box.height} (měřítko {scale:.2f})')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    owl()
    envelopes()
    ornaments()
    eggs()
    clouds()
    forest()
    chutes()
    gifts()
