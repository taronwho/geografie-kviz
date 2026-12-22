# Hádej, co jsem a Hádej, kde jsem – nový vzhled (docs/obrazky/88-hadej-vzhled.md): obrázky z generátoru v branding/hadej/vzhled/
# → icons/hadej/*.webp. Papíry na stopy a nápovědy (svitek, pergament, kartotéka, lísteček, telegram, deník, výstřižek, letenka,
# štítek, kus mapy, jízdenka, letecká obálka, zápisník, desky spisu) se vyříznou z tmavého pozadí #2d3034 s měkkým okrajem bez hala
# a zmenší; v CSS se natahují přes border-image (9 částí, hodnoty řezů v docs/obrazky/88-hadej-vzhled.md). Pečeti, žetony, špendlíky,
# sponka, páska a zalepená obálka se vyříznou stejně a ořežou na obsah. Korková nástěnka se rozdělí na dřevěný rám (9 částí,
# průhledný střed) a dlaždici korku (zrcadlením bez švů). Mapa a pruhy pracovny a cestovatelského stolu se jen zmenší.
# Rám razítka (černý na bílém) se převede na barevné razítko s průhledností, zrno inkoustu je maska ze šumu.
# Sovy (detektiv, cestovatel) mají krémový okraj samolepky: vyříznutí přes scripts/topic-icons.py cut(), k tomu výřez hlavy.
# Spuštění: python3 scripts/hadej-vzhled-art.py   (Pillow, numpy, opencv)
import importlib.util, os
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'branding', 'hadej', 'vzhled')
OUT = os.path.join(ROOT, 'icons', 'hadej')
spec = importlib.util.spec_from_file_location('topic_icons', os.path.join(ROOT, 'scripts', 'topic-icons.py'))
icons = importlib.util.module_from_spec(spec)
spec.loader.exec_module(icons)


def src(name):
    return os.path.join(SRC, f'{name}.jpg')


def save(im, name, width=None, quality=84, lossless=False):
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path = os.path.join(OUT, f'{name}.webp')
    if lossless:
        im.save(path, 'WEBP', lossless=True, quality=100, method=6)
    else:
        im.save(path, 'WEBP', quality=quality, method=6, alpha_quality=90)
    print(f'{name}: {im.size[0]} × {im.size[1]}, {os.path.getsize(path) // 1024} kB')
    return im


def cutout(a, tol=22, band=4):
    # Pozadí = barva okraje obrázku a vše jí podobné, co souvisí s okrajem. Tmavě vínový obrys má skoro barvu pozadí (vzdálenost
    # jen asi 45), proto se průhlednost v pásmu kolem počítá dvojím způsobem:
    # - pixel na přímce pozadí → barva obrysu (O, medián tmavě vínových pixelů u okraje): průhlednost = poloha na přímce, barva = O
    #   (obrys zůstane celý, měkký a bez šedého nebo krémového lemu),
    # - jiný pixel (světlý předmět přímo na pozadí, např. páska): průmět na přímku pozadí → barva předmětu v okolí.
    # Zbytky pod 12 % krytí zmizí (šum JPEG kolem okraje).
    a = a.astype(np.float32)
    H, W, _ = a.shape
    border = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((a - bg) ** 2).sum(axis=2))
    near = (dist < tol).astype(np.uint8)
    _, lab = cv2.connectedComponents(near, connectivity=4)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    outside = np.isin(lab, list(edge)) & (near > 0)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * band + 1, 2 * band + 1))
    grown = cv2.dilate(outside.astype(np.uint8), k) > 0
    ring = grown & ~outside
    wide = cv2.dilate(outside.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))) > 0
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    maroon = wide & ~outside & (r - g > 30) & (a.mean(axis=2) < 120)
    O = np.median(a[maroon], axis=0) if maroon.sum() > 50 else np.array([80, 28, 40], np.float32)
    inner = (~grown).astype(np.float32)
    ks = 4 * band + 1
    num = cv2.GaussianBlur(a * inner[..., None], (ks, ks), 0)
    den = cv2.GaussianBlur(inner, (ks, ks), 0)[..., None]
    F = np.where(den > 1e-3, num / np.maximum(den, 1e-3), a)
    d = F - bg
    alpha = np.ones((H, W), np.float32)
    alpha[outside] = 0
    alpha_f = ((a - bg) * d).sum(axis=2) / np.maximum((d * d).sum(axis=2), 1.0)
    do = O - bg
    t = ((a - bg) * do).sum(axis=2) / max(float((do * do).sum()), 1.0)
    perp = np.sqrt((((a - bg) - t[..., None] * do) ** 2).sum(axis=2))
    on_line = ring & (perp < 22) & (t > -0.3) & (t < 1.4)
    other = ring & ~on_line
    alpha[on_line] = np.clip(t[on_line], 0, 1)
    alpha[other] = np.clip(alpha_f[other], 0, 1)
    rgb = a.copy()
    soft = on_line & (t < 0.95)
    rgb[soft] = O
    rgb[other] = F[other]
    alpha[ring & (alpha < 0.12)] = 0
    out = np.dstack([rgb, alpha * 255]).clip(0, 255).round().astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def trim(im, pad=2):
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def read(name):
    return np.asarray(Image.open(src(name)).convert('RGB'))


# Papíry: šířka ve hře (px souboru); řezy pro border-image jsou v docs/obrazky/88-hadej-vzhled.md a v CSS
PAPERS = {
    'svitek': 720, 'pergamen': 720, 'kartoteka': 720, 'listek': 720, 'telegram': 720, 'denik': 720, 'vystrizek': 720,
    'letenka': 720, 'stitek': 720, 'mapa': 720, 'jizdenka': 720, 'obalka': 720, 'zapisnik': 720, 'desky': 720,
}
# Předměty: šířka souboru (px)
THINGS = {
    'pecet-zelena': 96, 'pecet-cervena': 96, 'pecet-zlata': 96, 'pecet-modra': 96,
    'zeton-bronz': 72, 'zeton-stribro': 72, 'zeton-zlato': 72,
    'spendlik-cerveny': 64, 'spendlik-zluty': 64, 'spendlik-modry': 64,
    'sponka': 48, 'paska': 128, 'obalka-zavrena': 96,
}


def obalka_bez_pismene(a):
    # Generátor dal na pečeť zalepené obálky písmeno S: vnitřek pečeti (kruh r = 40 px kolem 512, 515) se zalije okolní červenou
    a = a.copy()
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    disc = (yy - 515) ** 2 + (xx - 512) ** 2 < 40 ** 2
    lum = a.astype(np.float32).mean(axis=2)
    med = np.median(lum[disc])
    mask = (disc & (np.abs(lum - med) > 14)).astype(np.uint8) * 255
    mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    return cv2.inpaint(a, mask, 6, cv2.INPAINT_TELEA)


def mapa_bez_cislice(a):
    # Na mapě v rukou cestovatele vyšla klikyhák podobná číslici 3 (x 255–285, y 648–682 ve zdroji): zalije se papírem mapy
    a = a.copy()
    mask = np.zeros(a.shape[:2], np.uint8)
    mask[646:684, 252:288] = 255
    lum = a.astype(np.float32).mean(axis=2)
    mask = ((mask > 0) & (lum < 170)).astype(np.uint8) * 255
    mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    return cv2.inpaint(a, mask, 5, cv2.INPAINT_TELEA)


def resample_cols(band, start, width, out_w):
    # Sloupce band[:, start : start + width] (zlomková šířka) převzorkované na out_w sloupců (lineárně)
    xs = start + (np.arange(out_w) + 0.5) * width / out_w - 0.5
    x0 = np.clip(np.floor(xs).astype(int), 0, band.shape[1] - 1)
    x1 = np.clip(x0 + 1, 0, band.shape[1] - 1)
    t = (xs - np.floor(xs))[None, :, None]
    return band[:, x0] * (1 - t) + band[:, x1] * t


def widen(im, x0, extra, top, bottom, p_top, p_bottom):
    # Rozšíření papíru s pravidelným okrajem (pruhy letecké obálky, zoubky výstřižku), aby se ve hře natahoval co nejméně:
    # horní a dolní pás (top, bottom px) dostanou vložený celý počet svých period (vzorek těsně před x0, navazuje bez švu),
    # prostřední řádky (hladký papír) se v okolí x0 jen roztáhnou. Vrací obrázek a skutečně vloženou šířku.
    a = np.asarray(im).astype(np.float32)
    H = a.shape[0]
    n_top = max(1, round(extra / p_top))
    add = round(n_top * p_top)
    n_bottom = max(1, round(add / p_bottom))
    bands = []
    for rows, p, n in ((slice(0, top), p_top, n_top), (slice(H - bottom, H), p_bottom, n_bottom)):
        band = a[rows]
        # Nový sloupec j leží na fázi u = j · n·p / add; vzorek z jedné periody těsně před x0 (u mod p), takže vložený kus
        # začíná i končí ve stejné fázi jako okolí
        u = (np.arange(add) + 0.5) * (n * p) / add
        xs = x0 - p + np.mod(u, p) - 0.5
        i0 = np.clip(np.floor(xs).astype(int), 0, band.shape[1] - 1)
        i1 = np.clip(i0 + 1, 0, band.shape[1] - 1)
        t = (xs - np.floor(xs))[None, :, None]
        piece = band[:, i0] * (1 - t) + band[:, i1] * t
        bands.append(np.concatenate([band[:, :x0], piece, band[:, x0:]], axis=1))
    mid = a[top:H - bottom]
    span = 120
    stretched = resample_cols(mid, x0 - span, 2 * span, 2 * span + add)
    mid = np.concatenate([mid[:, :x0 - span], stretched, mid[:, x0 + span:]], axis=1)
    out = np.concatenate([bands[0], mid, bands[1]], axis=0)
    return Image.fromarray(out.clip(0, 255).round().astype(np.uint8), 'RGBA'), add


def cut_cols(im, x1, x2, feather=12):
    # Vystřižení svislého pruhu [x1, x2) hladké stránky s plynulým přechodem (feather px) přes šev
    a = np.asarray(im).astype(np.float32)
    left, right = a[:, :x1], a[:, x2:]
    w = np.linspace(0, 1, feather)[None, :, None]
    blend = left[:, -feather:] * (1 - w) + right[:, :feather] * w
    out = np.concatenate([left[:, :-feather], blend, right[:, feather:]], axis=1)
    return Image.fromarray(out.clip(0, 255).round().astype(np.uint8), 'RGBA')


# Periody pravidelných okrajů (px papíru 720 px širokého, změřeno autokorelací): pruhy obálky nahoře a dole mají
# každý jinou délku (generátor je nekreslil stejně), zoubky výstřižku skoro stejné
PERIODS = {'obalka': (99.85, 80.86, 24, 24), 'vystrizek': (29.04, 29.42, 30, 30)}


def papers():
    for name, width in PAPERS.items():
        im = trim(cutout(read(name)))
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        if name == 'denik':
            # Záložka (x 491–516) blíž k pravému okraji desek: pryč prázdná stránka mezi ní a okrajem (x 540–660)
            im = cut_cols(im, 540, 660)
        if name in PERIODS:
            p_top, p_bottom, top, bottom = PERIODS[name]
            im, add = widen(im, im.width // 2, 500, top, bottom, p_top, p_bottom)
            print(f'  {name}: vloženo {add} px')
        save(im, f'papir-{name}', quality=86)


def things():
    for name, width in THINGS.items():
        a = read(name)
        if name == 'obalka-zavrena':
            a = obalka_bez_pismene(a)
        save(trim(cutout(a)), name, width, quality=88)


def cork():
    a = np.asarray(Image.open(src('korek')).convert('RGB'))
    # Rám: celý obrázek zmenšený na 256 px, střed (vše uvnitř rámu) průhledný; tloušťka rámu se měří ve zdroji
    lum = a.astype(np.float32).mean(axis=2)
    im = Image.fromarray(a).convert('RGBA')
    H, W = lum.shape
    edge = FRAME_PX
    al = np.full((H, W), 255, np.uint8)
    al[edge:H - edge, edge:W - edge] = 0
    im.putalpha(Image.fromarray(al))
    save(im, 'korek-ram', 256, quality=86)
    # Korek: čtverec ze středu, zrcadlení 2 × 2 → dlaždice bez švů
    c = a[H // 2 - 160:H // 2 + 160, W // 2 - 160:W // 2 + 160]
    tile = np.vstack([np.hstack([c, c[:, ::-1]]), np.hstack([c[::-1], c[::-1, ::-1]])])
    save(Image.fromarray(tile), 'korek', 320, quality=72)


FRAME_PX = 86  # vnější okraj rámu až po konec stínu uvnitř tmavé linky (px zdroje 1024 × 1024, změřeno na řádku a sloupci středem)


def scenes():
    save(Image.open(src('pracovna')).convert('RGB'), 'pas-pracovna', 960, quality=80)
    save(Image.open(src('cesta')).convert('RGB'), 'pas-cesta', 960, quality=80)
    save(Image.open(src('mapa-podklad')).convert('RGB'), 'mapa-podklad', 800, quality=78)


def stamps():
    # Rám razítka: černá → plná barva, bílá → průhledná (krytí podle tmavosti), ořez na obsah
    g = np.asarray(Image.open(src('razitko')).convert('L')).astype(np.float32)
    ink = np.clip((235 - g) / (235 - 40), 0, 1)
    ys, xs = np.nonzero(ink > 0.3)
    box = (xs.min() - 3, ys.min() - 3, xs.max() + 4, ys.max() + 4)
    for name, color in (('razitko-zelene', (4, 120, 87)), ('razitko-cervene', (190, 18, 60))):
        out = np.dstack([np.full_like(g, color[0]), np.full_like(g, color[1]), np.full_like(g, color[2]), ink * 255]).round().astype(np.uint8)
        save(Image.fromarray(out, 'RGBA').crop(box), name, 360, quality=90)
    # Zrno inkoustu: maska 128 × 128 (bílá = inkoust drží, průhledná místa = vyšlapané skvrnky), opakuje se bez švů
    rng = np.random.default_rng(88)
    n = rng.random((128, 128)).astype(np.float32)
    n = cv2.GaussianBlur(np.tile(n, (3, 3)), (0, 0), 1.6)[128:256, 128:256]
    n = (n - n.min()) / (n.max() - n.min())
    fine = rng.random((128, 128)) > 0.04
    al = np.clip((n - 0.22) / 0.12, 0, 1) * fine
    al = 0.25 + 0.75 * al
    out = np.dstack([np.full((128, 128, 3), 255, np.float32), al * 255]).round().astype(np.uint8)
    save(Image.fromarray(out, 'RGBA'), 'razitko-zrno', quality=90, lossless=True)


def owls():
    for name in ('sova-detektiv', 'sova-cestovatel'):
        path = src(name)
        if name == 'sova-cestovatel':
            fixed = mapa_bez_cislice(np.asarray(Image.open(path).convert('RGB')))
            path = os.path.join(OUT, '_sova.png')
            Image.fromarray(fixed).save(path)
        im = icons.cut(path, name)
        if path.endswith('_sova.png'):
            os.remove(path)
        save(im, name, 320, quality=86)
        # Hlava do medailonku v hlavičce: čtverec kolem hlavy (podíly ořezané sovy, HEAD)
        x0, y0, x1 = HEAD[name]
        w = im.width
        side = round((x1 - x0) * w)
        left, top = round(x0 * w), round(y0 * im.height)
        save(im.crop((left, top, left + side, top + side)), f'{name}-hlava', 128, quality=86)


# Hlavička her (22. 12. 2026, docs/obrazky/88-hadej-vzhled.md č. 2850–2853): kulatý mosazný rámeček tlačítek, zlatý otazník pravidel,
# bílá vlajka Vzdát a mosazný štítek počítadla (border-image, řez = polovina výšky). Šířka souboru (px), asi 3× velikost ve hře.
HEAD_ICONS = {'tlacitko-kulate': 120, 'otaznik': 72, 'vlajka': 72, 'stitek-mosazny': 300}


def head_icons():
    for name, width in HEAD_ICONS.items():
        save(trim(cutout(read(name))), name, width, quality=88)


# Výřez hlavy (levý okraj, horní okraj, pravý okraj jako podíl šířky a výšky ořezané sovy), nastaveno podle náhledu
HEAD = {'sova-detektiv': (0.10, 0.0, 0.84), 'sova-cestovatel': (0.25, 0.0, 0.80)}


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    import sys
    if sys.argv[1:] == ['hlavicka']:
        head_icons()
        sys.exit()
    papers()
    things()
    cork()
    scenes()
    stamps()
    owls()
    head_icons()
