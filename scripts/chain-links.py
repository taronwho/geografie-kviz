# Články řetězu pro pás v Řetězovce: branding/ikony/clanek*.png → icons/retez/{celem,bokem,prasknuty,bokem-prasknuty}.webp
# Pozadí se vyřízne jako u ikon (scripts/topic-icons.py), článek se otočí podle hlavní osy na ležato, ořízne a uloží.
# celem = článek s velkým otvorem (clanek.png), bokem = článek z boku zúžený na tenkou tyčku (poměr stran 5 : 1), která prochází
# otvory sousedních článků (dřívější pás v chain.js kreslil její bližší polovinu ještě jednou přes obruč, takže je řetěz provlečený),
# prasknuty = prasklý velký článek, obruč (bez jisker a úlomků vpravo, BROKEN_BODY) je stejně široká jako celem. bokem-prasknuty = tenký článek
# přelomený uprostřed: obrázek bokem rozříznutý klikatou prasklinou, konce u lomu klesnou a nad nimi jsou jiskry. Oba tak zůstanou v řetězu
# provlečené a stejně velké jako ostatní (hlášení hráče 27. 12. 2026, dřív byl prasklý článek malý a jen položený přes řetěz). Spuštění: python3 scripts/chain-links.py   (Pillow, numpy)
import math, os, importlib.util
import numpy as np
from PIL import Image, ImageDraw

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
spec = importlib.util.spec_from_file_location('topic_icons', os.path.join(root, 'scripts', 'topic-icons.py'))
icons = importlib.util.module_from_spec(spec)
spec.loader.exec_module(icons)

def axis_angle(im):
    # Úhel hlavní osy neprůhledné části (ve stupních, proti směru hodinových ručiček, jak ho čeká Image.rotate)
    a = np.asarray(im)[..., 3] > 40
    ys, xs = np.nonzero(a)
    cov = np.cov(np.vstack([xs - xs.mean(), ys - ys.mean()]))
    vec = np.linalg.eigh(cov)[1][:, 1]
    return -np.degrees(np.arctan2(vec[1], vec[0]))

def upright(name):
    im = icons.cut(os.path.join(root, 'branding', 'ikony', f'{name}.png'), name)
    angle = axis_angle(im)
    angle = (angle + 90) % 180 - 90  # osa je bez směru: otočí se o nejmenší úhel
    if abs(angle) > 2:
        im = im.rotate(-angle, resample=Image.BICUBIC, expand=True)
    return im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())

BROKEN_BODY = 0.857  # jaká část šířky prasklého článku je obruč
DARK, CREAM, SPARK = (62, 14, 38, 255), (255, 214, 164, 255), (255, 122, 61, 255)
BAR_PAD = 26  # místo nad a pod přelomeným článkem na jiskry a klesající konce (střed obrázku = střed článku)

def snapped(bar, width, height, k=4):
    W, H, pad = width * k, height * k, BAR_PAD * k
    whole = Image.new('RGBA', (W, H + 2 * pad), (0, 0, 0, 0))
    whole.alpha_composite(bar.resize((W, H), Image.LANCZOS), (0, pad))
    size = whole.size
    out = Image.new('RGBA', size, (0, 0, 0, 0))
    solid = whole.getchannel('A')
    zigzag = [(0, -5), (0.26, 5), (0.5, -4), (0.74, 6), (1, -3)]
    for side in (-1, 1):
        line = [(W / 2 + (side * 9 + dx) * k, pad - 4 * k + t * (H + 8 * k)) for t, dx in zigzag]
        edge = 0 if side < 0 else W
        cut = Image.new('L', size, 0)
        ImageDraw.Draw(cut).polygon([(edge, line[0][1])] + line + [(edge, line[-1][1])], fill=255)
        # Lom má stejný okraj jako zbytek článku: krémový proužek a za ním tmavý obrys
        piece = whole.copy()
        ink = ImageDraw.Draw(piece)
        ink.line(line, fill=DARK, width=13 * k, joint='curve')
        ink.line(line, fill=CREAM, width=6 * k, joint='curve')
        piece.putalpha(Image.fromarray(np.minimum(np.asarray(solid), np.asarray(cut))))
        pivot = ((0.1 if side < 0 else 0.9) * W, pad + H / 2)
        out.alpha_composite(piece.rotate(side * 8, resample=Image.BICUBIC, center=pivot))
    pen = ImageDraw.Draw(out)
    for tone, extra in ((CREAM, 2.6), (SPARK, 0)):
        for angle, near, far, half in ((-122, 6, 20, 3.4), (-90, 7, 25, 3.8), (-58, 6, 20, 3.4)):
            a = math.radians(angle)
            ux, uy = math.cos(a), math.sin(a)
            cx, cy = W / 2, pad + H / 2 - 1 * k
            base, tip, h = (near - extra) * k, (far + extra) * k, (half + extra) * k
            pen.polygon([(cx + ux * base - uy * extra * 0.5 * k, cy + uy * base + ux * extra * 0.5 * k), (cx + ux * tip - uy * h, cy + uy * tip + ux * h),
                         (cx + ux * tip + uy * h, cy + uy * tip - ux * h), (cx + ux * base + uy * extra * 0.5 * k, cy + uy * base - ux * extra * 0.5 * k)], fill=tone)
    return out.resize((width, height + 2 * BAR_PAD), Image.LANCZOS)

def save(im, out):
    path = os.path.join(root, 'icons', 'retez', f'{out}.webp')
    im.save(path, 'WEBP', quality=90, method=6)
    print(out, im.size, os.path.getsize(path), 'B')

if __name__ == '__main__':
    os.makedirs(os.path.join(root, 'icons', 'retez'), exist_ok=True)
    fit = lambda im, width: im.resize((width, max(1, round(im.height * width / im.width))), Image.LANCZOS)
    save(fit(upright('clanek'), 160), 'celem')
    bar = upright('clanek-bokem')
    save(bar.resize((176, 35), Image.LANCZOS), 'bokem')
    save(fit(upright('clanek-prasknuty'), round(160 / BROKEN_BODY)), 'prasknuty')
    save(snapped(bar, 176, 35), 'bokem-prasknuty')
